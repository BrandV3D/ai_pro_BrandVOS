using System.Buffers.Binary;
using System.Diagnostics;
using NAudio.Dsd;
using NAudio.Dsd.Dsd2Pcm;
using NAudio.Wave;
using LibVLCSharp.Shared;

namespace VinylPlayer;

sealed class DsdPcmWaveStream : Stream
{
    const int HeaderSize = 44;
    readonly DsdReader _source;
    readonly WaveFormat _format;
    readonly byte[] _header;
    PcmProvider _pcm;
    bool _primed;
    long _position;

    public DsdPcmWaveStream(string path)
    {
        var (source, pcm, format, header) = Create(path);
        _source = source;
        _pcm = pcm;
        _format = format;
        _header = header;
    }

    static (DsdReader Source, PcmProvider Pcm, WaveFormat Format, byte[] Header) Create(string path)
    {
        var source = new DsdReader(path);
        PcmProvider? pcm = null;
        try
        {
            var sampleRate = source.WaveFormat.SampleRate >= 5_644_800 ? 176_400 : 88_200;
            const int bitsPerSample = 24;
            var channels = source.WaveFormat.Channels;
            var target = new WaveFormat(sampleRate, bitsPerSample, channels);
            var duration = source.TotalTime.TotalSeconds;
            var estimatedBytes = duration * target.AverageBytesPerSecond;
            while (estimatedBytes > uint.MaxValue - 36 && sampleRate > 44_100)
            {
                sampleRate /= 2;
                target = new WaveFormat(sampleRate, bitsPerSample, channels);
                estimatedBytes = duration * target.AverageBytesPerSecond;
            }

            pcm = new PcmProvider(source, target, DitherType.TriangularPDF, FilterType.Kaiser, 4);
            return (source, pcm, target, CreateWaveHeader(pcm));
        }
        catch
        {
            pcm?.Dispose();
            source.Dispose();
            throw;
        }
    }

    void EnsurePrimed()
    {
        if (_primed) return;

        var requiredBytes = Math.Min(_pcm.Length, Math.Max(_format.BlockAlign, _format.AverageBytesPerSecond / 10));
        var timeout = Stopwatch.StartNew();
        while (_pcm.BufferSize.TotalSeconds * _pcm.WaveFormat.AverageBytesPerSecond < requiredBytes)
        {
            if (timeout.Elapsed > TimeSpan.FromSeconds(10))
                throw new IOException("Timed out while decoding the DSD audio stream.");
            Thread.Sleep(10);
        }

        // Clear the decoder's startup delay before LibVLC reads, so it cannot shift the stream position.
        _pcm.DelayMilliseconds = 0;
        var silence = new byte[_format.BlockAlign];
        if (_pcm.Read(silence, 0, silence.Length) != silence.Length)
            throw new IOException("Unable to initialize the decoded DSD stream.");
        _primed = true;
    }

    void SeekPcm(long position)
    {
        var safeSeekPosition = Math.Max(_format.BlockAlign, _format.AverageBytesPerSecond / 10);
        if (position >= safeSeekPosition)
        {
            _pcm.Position = position;
            return;
        }

        _pcm.Dispose();
        _source.Position = 0;
        _pcm = new PcmProvider(_source, _format, DitherType.TriangularPDF, FilterType.Kaiser, 4);
        _primed = false;
        EnsurePrimed();

        var skipBuffer = new byte[Math.Min(4096, Math.Max(_format.BlockAlign, (int)position))];
        while (_pcm.Position < position)
        {
            var count = (int)Math.Min(skipBuffer.Length, position - _pcm.Position);
            var read = _pcm.Read(skipBuffer, 0, count);
            if (read == 0) throw new IOException("Unable to seek within the decoded DSD stream.");
        }
    }

    static byte[] CreateWaveHeader(PcmProvider pcm)
    {
        var dataSize = pcm.Length;
        if (dataSize > uint.MaxValue - 36)
            throw new NotSupportedException("The decoded PCM audio is too large for a WAV stream.");

        var format = pcm.WaveFormat;
        var header = new byte[HeaderSize];
        "RIFF"u8.CopyTo(header);
        BinaryPrimitives.WriteUInt32LittleEndian(header.AsSpan(4), (uint)(dataSize + 36));
        "WAVEfmt "u8.CopyTo(header.AsSpan(8));
        BinaryPrimitives.WriteUInt32LittleEndian(header.AsSpan(16), 16);
        BinaryPrimitives.WriteUInt16LittleEndian(header.AsSpan(20), 1);
        BinaryPrimitives.WriteUInt16LittleEndian(header.AsSpan(22), (ushort)format.Channels);
        BinaryPrimitives.WriteUInt32LittleEndian(header.AsSpan(24), (uint)format.SampleRate);
        BinaryPrimitives.WriteUInt32LittleEndian(header.AsSpan(28), (uint)format.AverageBytesPerSecond);
        BinaryPrimitives.WriteUInt16LittleEndian(header.AsSpan(32), (ushort)format.BlockAlign);
        BinaryPrimitives.WriteUInt16LittleEndian(header.AsSpan(34), (ushort)format.BitsPerSample);
        "data"u8.CopyTo(header.AsSpan(36));
        BinaryPrimitives.WriteUInt32LittleEndian(header.AsSpan(40), (uint)dataSize);
        return header;
    }

    public override bool CanRead => true;
    public override bool CanSeek => true;
    public override bool CanWrite => false;
    public override long Length => HeaderSize + _pcm.Length;
    public override long Position
    {
        get => _position;
        set => Seek(value, SeekOrigin.Begin);
    }

    public override int Read(byte[] buffer, int offset, int count)
    {
        ArgumentNullException.ThrowIfNull(buffer);
        ArgumentOutOfRangeException.ThrowIfNegative(offset);
        ArgumentOutOfRangeException.ThrowIfNegative(count);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(offset + count, buffer.Length);
        EnsurePrimed();

        var remaining = (int)Math.Min(count, Length - _position);
        if (remaining <= 0) return 0;

        var copied = 0;
        if (_position < HeaderSize)
        {
            copied = (int)Math.Min(remaining, HeaderSize - _position);
            _header.AsSpan((int)_position, copied).CopyTo(buffer.AsSpan(offset, copied));
            _position += copied;
            remaining -= copied;
        }

        if (remaining > 0)
        {
            var pcmPosition = _position - HeaderSize;
            if (_pcm.Position != pcmPosition) SeekPcm(pcmPosition);
            var read = _pcm.Read(buffer, offset + copied, remaining);
            _position += read;
            copied += read;
        }
        return copied;
    }

    public override long Seek(long offset, SeekOrigin origin)
    {
        var position = origin switch
        {
            SeekOrigin.Begin => offset,
            SeekOrigin.Current => _position + offset,
            SeekOrigin.End => Length + offset,
            _ => throw new ArgumentOutOfRangeException(nameof(origin))
        };
        _position = Math.Clamp(position, 0, Length);
        return _position;
    }

    public override void Flush() { }
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _pcm.Dispose();
            _source.Dispose();
        }
        base.Dispose(disposing);
    }
}

sealed class DsdPlaybackInput : IDisposable
{
    readonly DsdPcmWaveStream _stream;
    public StreamMediaInput MediaInput { get; }

    public DsdPlaybackInput(string path)
    {
        _stream = new DsdPcmWaveStream(path);
        MediaInput = new StreamMediaInput(_stream);
    }

    public void Dispose()
    {
        MediaInput.Dispose();
        _stream.Dispose();
    }
}
