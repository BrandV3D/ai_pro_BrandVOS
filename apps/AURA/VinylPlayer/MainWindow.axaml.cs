using System.Collections.ObjectModel;
using System.Text.Json;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Platform.Storage;
using Avalonia.Threading;

namespace VinylPlayer;

public partial class MainWindow : Window
{
    static readonly (string Id, string Name)[] Stations =
    {
        ("groovesalad", "Groove Salad - Downtempo"), ("7soul", "Seven Inch Soul - Vintage Soul"),
        ("bootliquor", "Boot Liquor - Americana"), ("covers", "Covers - Familiar Songs"),
        ("indiepop", "Indie Pop Rocks! - Indie Rock"), ("illstreet", "Illinois Street Lounge - Vintage Lounge"),
        ("beatblender", "Beat Blender - Deep House"), ("brfm", "Black Rock FM - Eclectic"),
        ("cliqhop", "cliqhop idm - Electronic"), ("deepspaceone", "Deep Space One - Ambient"),
        ("defcon", "DEF CON Radio - Electronic"), ("digitalis", "Digitalis - Alternative"),
        ("doomed", "Doomed - Dark Ambient"), ("dronezone", "Drone Zone - Ambient"),
        ("dubstep", "Dub Step Beyond - Bass"), ("fluid", "Fluid - Instrumental Hip-Hop"),
        ("folkfwd", "Folk Forward - Indie Folk"), ("gsclassic", "Groove Salad Classic - Downtempo"),
    };

    sealed class Settings
    {
        public int Volume { get; set; } = 100;
        public bool Shuffle { get; set; }
        public bool Repeat { get; set; }
        public bool EqOn { get; set; }
        public double Preamp { get; set; }
        public double[] Bands { get; set; } = new double[10];
        public double Crackle { get; set; }
        public double Dust { get; set; }
    }

    readonly AudioEngine _engine;
    readonly Library _lib = new();
    readonly ObservableCollection<Track> _queue = new();
    readonly List<string> _hist = new();
    readonly Slider[] _eqSliders = new Slider[10];
    readonly DispatcherTimer _saveTimer = new() { Interval = TimeSpan.FromSeconds(1) };
    readonly Random _rng = new();
    readonly Dictionary<string, Button> _navButtons = new();
    Settings _set = new();
    List<Track> _songs = new();
    Track? _cur;
    int _qi = -1;
    int _hi = -1;
    string _view = "home";
    string _beforeSearch = "home";
    string _detailKey = "";
    bool _loading = true, _seeking, _radio, _devicesLoaded, _navBusy;
    long _lastLen;

    static string SettingsPath => System.IO.Path.Combine(Library.DataDir, "settings.json");

    public MainWindow()
    {
        InitializeComponent();
        _engine = new AudioEngine();
        _lib.Load();
        try { if (File.Exists(SettingsPath)) _set = JsonSerializer.Deserialize<Settings>(File.ReadAllText(SettingsPath)) ?? new(); } catch { }
        if (_set.Bands.Length != 10) _set.Bands = new double[10];

        SongList.ItemsSource = _songs;
        QueueList.ItemsSource = _queue;
        _queue.CollectionChanged += (_, _) => QueueHint.IsVisible = _queue.Count == 0 && !AdvPanel.IsVisible;
        StationList.ItemsSource = Stations.Select(s => s.Name).ToList();
        EqPreset.ItemsSource = AudioEngine.Presets.Select(p => p.Name).Append("Custom").ToList();
        BuildEqSliders();

        VolumeSlider.Value = _set.Volume;
        ShuffleBtn.IsChecked = _set.Shuffle;
        RepeatBtn.IsChecked = _set.Repeat;
        EqEnable.IsChecked = _set.EqOn;
        PreampSlider.Value = _set.Preamp;
        for (int i = 0; i < 10; i++) _eqSliders[i].Value = _set.Bands[i];
        CrackleSlider.Value = _set.Crackle;
        DustSlider.Value = _set.Dust;
        _engine.Volume = _set.Volume;
        VolumeText.Text = _set.Volume + "%";
        PreampText.Text = $"{_set.Preamp:0} dB";
        CrackleText.Text = $"{_set.Crackle:0}%";
        DustText.Text = $"{_set.Dust:0}%";
        _loading = false;
        ApplyEq();
        ApplyNoise();
        UpdateAdvanced();

        WireEvents();
        BuildNav();
        Navigate("home");
    }

    void WireEvents()
    {
        _saveTimer.Tick += (_, _) => { _saveTimer.Stop(); try { _lib.Save(); } catch { } };

        _engine.Ended += () => Dispatcher.UIThread.Post(() => { if (!_radio) Advance(true); });
        _engine.StateChanged += () => Dispatcher.UIThread.Post(UpdatePlayState);
        _engine.LengthChanged += l => Dispatcher.UIThread.Post(() => { _lastLen = l; DurationText.Text = Fmt.Time(l); });
        _engine.TimeChanged += t => Dispatcher.UIThread.Post(() =>
        {
            TimeText.Text = Fmt.Time(t);
            if (!_seeking && _lastLen > 0) SeekSlider.Value = Math.Clamp(t * 1000.0 / _lastLen, 0, 1000);
        });
        _engine.Error += m => Dispatcher.UIThread.Post(() => SubtitleText.Text = "Playback error: " + m);

        PlayBtn.Click += (_, _) => TogglePlay();
        MiniPlay.Click += (_, _) => TogglePlay();
        StopBtn.Click += (_, _) => { _engine.Stop(); SeekSlider.Value = 0; TimeText.Text = "0:00"; UpdatePlayState(); };
        NextBtn.Click += (_, _) => Advance(false);
        MiniNext.Click += (_, _) => Advance(false);
        PrevBtn.Click += (_, _) => Previous();
        MiniPrev.Click += (_, _) => Previous();
        BackBtn.Click += (_, _) => Step(-1);
        FwdBtn.Click += (_, _) => Step(1);
        ShuffleBtn.IsCheckedChanged += (_, _) => { _set.Shuffle = ShuffleBtn.IsChecked == true; SaveSettings(); };
        RepeatBtn.IsCheckedChanged += (_, _) => { _set.Repeat = RepeatBtn.IsChecked == true; SaveSettings(); };

        SeekSlider.AddHandler(PointerPressedEvent, (_, _) => _seeking = true, RoutingStrategies.Tunnel, true);
        SeekSlider.AddHandler(PointerReleasedEvent, (_, _) =>
        {
            if (_seeking && _engine.HasMedia && _lastLen > 0 && !_radio) _engine.Time = (long)(SeekSlider.Value / 1000.0 * _lastLen);
            _seeking = false;
        }, RoutingStrategies.Tunnel, true);

        VolumeSlider.ValueChanged += (_, e) =>
        {
            if (_loading) return;
            _set.Volume = (int)e.NewValue;
            _engine.Volume = _set.Volume;
            VolumeText.Text = _set.Volume + "%";
            SaveSettings();
            UpdateAdvanced();
        };

        SearchBox.TextChanged += (_, _) => OnSearch();

        SongList.DoubleTapped += (_, _) =>
        {
            if (SongList.SelectedItem is Track t) PlayList(_songs, _songs.IndexOf(t));
        };
        SongList.AddHandler(PointerPressedEvent, OnSongPointer, RoutingStrategies.Tunnel);
        SongList.ContextMenu = new ContextMenu();
        SongList.ContextMenu.Opening += (_, e) => BuildSongMenu(e);
        QueueList.DoubleTapped += (_, _) =>
        {
            if (QueueList.SelectedItem is Track t) { _radio = false; PlayAt(_queue.IndexOf(t)); }
        };
        GridRepeater.AddHandler(Button.ClickEvent, OnCardClick);
        StationList.DoubleTapped += (_, _) => { if (StationList.SelectedIndex >= 0) PlayStation(StationList.SelectedIndex); };
        RadioStopBtn.Click += (_, _) => { _engine.Stop(); _radio = false; RadioStatus.Text = "Radio stopped."; UpdatePlayState(); };

        EqEnable.IsCheckedChanged += (_, _) => { if (!_loading) { _set.EqOn = EqEnable.IsChecked == true; ApplyEq(); SaveSettings(); UpdateAdvanced(); } };
        PreampSlider.ValueChanged += (_, _) => { PreampText.Text = $"{PreampSlider.Value:0} dB"; EqChanged(true); };
        EqPreset.SelectionChanged += (_, _) =>
        {
            int i = EqPreset.SelectedIndex;
            if (_loading || i < 0 || i >= AudioEngine.Presets.Length) return;
            var p = AudioEngine.Presets[i];
            _loading = true;
            PreampSlider.Value = p.Preamp;
            for (int b = 0; b < 10; b++) _eqSliders[b].Value = p.Bands[b];
            PreampText.Text = $"{p.Preamp:0} dB";
            EqEnable.IsChecked = true;
            _loading = false;
            _set.EqOn = true;
            EqChanged(false);
        };
        CrackleSlider.ValueChanged += (_, _) => { CrackleText.Text = $"{CrackleSlider.Value:0}%"; FxChanged(); };
        DustSlider.ValueChanged += (_, _) => { DustText.Text = $"{DustSlider.Value:0}%"; FxChanged(); };
        DeviceBox.SelectionChanged += (_, _) =>
        {
            if (!_loading && DeviceBox.SelectedIndex >= 0 && DeviceBox.SelectedIndex < _devices.Count)
                { _engine.SetOutputDevice(_devices[DeviceBox.SelectedIndex].Id); UpdateAdvanced(); }
        };

        KeyDown += OnKey;
        Closing += (_, _) =>
        {
            try { _lib.Save(); } catch { }
            SaveSettings(true);
            _engine.Dispose();
        };
    }

    List<(string Id, string Name)> _devices = new();

    // ---------- settings / eq / fx ----------
    void SaveSettings(bool now = false)
    {
        try { File.WriteAllText(SettingsPath, JsonSerializer.Serialize(_set)); } catch { }
    }

    void BuildEqSliders()
    {
        EqGrid.RowDefinitions.Add(new RowDefinition(GridLength.Star));
        EqGrid.RowDefinitions.Add(new RowDefinition(GridLength.Auto));
        for (int i = 0; i < 10; i++)
        {
            EqGrid.ColumnDefinitions.Add(new ColumnDefinition(GridLength.Star));
            var s = new Slider { Orientation = Orientation.Vertical, Minimum = -12, Maximum = 12, Value = 0, HorizontalAlignment = HorizontalAlignment.Center };
            Grid.SetColumn(s, i);
            s.ValueChanged += (_, _) => EqChanged(true);
            _eqSliders[i] = s;
            EqGrid.Children.Add(s);
            var l = new TextBlock { Text = AudioEngine.BandLabels[i], HorizontalAlignment = HorizontalAlignment.Center, Opacity = 0.6, FontSize = 12 };
            Grid.SetColumn(l, i);
            Grid.SetRow(l, 1);
            EqGrid.Children.Add(l);
        }
    }

    void EqChanged(bool custom)
    {
        if (_loading) return;
        _set.Preamp = PreampSlider.Value;
        for (int i = 0; i < 10; i++) _set.Bands[i] = _eqSliders[i].Value;
        if (custom)
        {
            _loading = true;
            EqPreset.SelectedIndex = AudioEngine.Presets.Length;
            _loading = false;
        }
        ApplyEq();
        SaveSettings();
        UpdateAdvanced();
    }

    void ApplyEq() => _engine.SetEqualizer(_set.EqOn, (float)_set.Preamp, _set.Bands.Select(b => (float)b).ToArray());

    void FxChanged()
    {
        if (_loading) return;
        _set.Crackle = CrackleSlider.Value;
        _set.Dust = DustSlider.Value;
        ApplyNoise();
        SaveSettings();
        UpdateAdvanced();
    }

    void ApplyNoise()
    {
        if (_set.Crackle > 0) _engine.SetNoiseBed("crackle", NoiseGen.Ensure("crackle"), (int)(_set.Crackle * 0.6));
        else _engine.SetNoiseBed("crackle", "", 0);
        if (_set.Dust > 0) _engine.SetNoiseBed("dust", NoiseGen.Ensure("dust"), (int)(_set.Dust * 0.35));
        else _engine.SetNoiseBed("dust", "", 0);
    }

    // ---------- navigation ----------
    void BuildNav()
    {
        NavPanel.Children.Clear();
        _navButtons.Clear();
        void Section(string t) => NavPanel.Children.Add(new TextBlock { Text = t, Classes = { "section" } });
        void Item(string key, string label, Action<Button>? extra = null)
        {
            var b = new Button { Content = label, Classes = { "nav" } };
            b.Click += (_, _) => { SearchBox.Text = ""; Navigate(key); };
            extra?.Invoke(b);
            _navButtons[key] = b;
            NavPanel.Children.Add(b);
        }
        Section("LIBRARY");
        Item("home", "⌂  Home");
        Item("playing", "▶  Playing");
        Item("recent", "◷  Recently Added");
        Item("artists", "♪  Artists");
        Item("albums", "▣  Albums");
        Item("songs", "♫  Songs");
        Item("genres", "≋  Genres");

        var head = new Grid { ColumnDefinitions = new ColumnDefinitions("*,Auto") };
        head.Children.Add(new TextBlock { Text = "PLAYLISTS", Classes = { "section" } });
        var plus = new Button { Content = "＋", Classes = { "flat" }, FontSize = 14, Padding = new Thickness(6, 0) };
        plus.Click += async (_, _) => await NewPlaylist(null);
        Grid.SetColumn(plus, 1);
        head.Children.Add(plus);
        NavPanel.Children.Add(head);
        Item("favorites", "♥  Favorites");
        foreach (var p in _lib.Playlists)
        {
            var name = p.Name;
            Item("playlist:" + name, "☰  " + name, b =>
            {
                var del = new MenuItem { Header = "Delete playlist" };
                del.Click += (_, _) =>
                {
                    _lib.Playlists.RemoveAll(x => x.Name == name);
                    _lib.Save();
                    BuildNav();
                    if (_view == "playlist:" + name) Navigate("home");
                    else HighlightNav();
                };
                b.ContextMenu = new ContextMenu { Items = { del } };
            });
        }

        Section("LISTEN");
        Item("radio", "◉  Radio");
        Section("AUDIO");
        Item("eq", "☰  Equalizer");
        Item("fx", "◎  Vinyl FX");
        Item("output", "🔊  Output");
        HighlightNav();
    }

    void HighlightNav()
    {
        foreach (var (k, b) in _navButtons) b.Classes.Set("active", k == _view);
    }

    void Navigate(string view)
    {
        if (_navBusy) return;
        if (_hi < 0 || _hist[_hi] != view)
        {
            if (_hi < _hist.Count - 1) _hist.RemoveRange(_hi + 1, _hist.Count - _hi - 1);
            _hist.Add(view);
            _hi = _hist.Count - 1;
        }
        _view = view;
        Render();
    }

    void Step(int d)
    {
        int n = _hi + d;
        if (n < 0 || n >= _hist.Count) return;
        _hi = n;
        _view = _hist[_hi];
        if (SearchBox.Text?.Length > 0) { _navBusy = true; SearchBox.Text = ""; _navBusy = false; }
        Render();
    }

    void OnSearch()
    {
        if (_navBusy) return;
        var q = SearchBox.Text?.Trim() ?? "";
        if (q.Length > 0)
        {
            if (_view != "search") _beforeSearch = _view;
            _view = "search";
        }
        else if (_view == "search") _view = _beforeSearch;
        Render();
    }

    static string Plural(int n, string s) => $"{n:N0} {s}{(n == 1 ? "" : "s")}";

    void Render()
    {
        HighlightNav();
        GridScroll.IsVisible = SongsPanel.IsVisible = EmptyPanel.IsVisible = false;
        RadioPanel.IsVisible = EqPanel.IsVisible = FxPanel.IsVisible = OutPanel.IsVisible = false;
        HomeBar.IsVisible = DetailHeader.IsVisible = false;
        SubtitleText.Text = "";
        var all = _lib.Tracks;
        string v = _view;
        PlayingPanel.IsVisible = v == "playing";
        if (v != "playing") ClearPlayingArt();

        switch (v)
        {
            case "playing":
                TitleText.Text = "Playing";
                UpdatePlayingView();
                return;
            case "radio":
                TitleText.Text = "Radio"; SubtitleText.Text = "SomaFM — commercial-free internet radio";
                RadioPanel.IsVisible = true; return;
            case "eq": TitleText.Text = "Equalizer"; EqPanel.IsVisible = true; return;
            case "fx": TitleText.Text = "Vinyl FX"; FxPanel.IsVisible = true; return;
            case "output":
                TitleText.Text = "Output"; OutPanel.IsVisible = true;
                if (!_devicesLoaded) LoadDevices();
                return;
        }

        if (all.Count == 0 && v != "search" && !v.StartsWith("playlist:"))
        {
            TitleText.Text = v switch { "favorites" => "Favorites", "songs" => "Songs", "artists" => "Artists", "albums" => "Albums", "genres" => "Genres", "recent" => "Recently Added", _ => "Home" };
            EmptyPanel.IsVisible = true;
            return;
        }

        if (v == "search")
        {
            var q = SearchBox.Text!.Trim();
            TitleText.Text = $"Search: {q}";
            ShowSongs(all.Where(t => Matches(t, q)).ToList());
            SubtitleText.Text = Plural(_songs.Count, "result");
            return;
        }

        switch (v)
        {
            case "home":
                TitleText.Text = "Home";
                SubtitleText.Text = $"{Plural(all.Count, "song")} · {Plural(all.Select(t => t.AlbumKey).Distinct().Count(), "album")} · {Plural(all.Select(t => t.ArtistName).Distinct().Count(), "artist")}";
                HomeBar.IsVisible = true;
                ShowCards(AlbumCards(all.OrderByDescending(t => t.Added)).Take(60));
                break;
            case "recent":
                TitleText.Text = "Recently Added";
                ShowCards(AlbumCards(all.OrderByDescending(t => t.Added)).Take(120));
                break;
            case "albums":
                TitleText.Text = "Albums";
                var al = AlbumCards(all).ToList();
                SubtitleText.Text = Plural(al.Count, "album");
                ShowCards(al);
                break;
            case "artists":
                TitleText.Text = "Artists";
                var ar = all.GroupBy(t => t.ArtistName).OrderBy(g => g.Key, StringComparer.CurrentCultureIgnoreCase)
                    .Select(g => new CardVM { Kind = "artist", Arg = g.Key, Title = g.Key, Subtitle = Plural(g.Count(), "song"), ArtKey = g.First().ArtKey, ArtPath = g.First().ArtPath }).ToList();
                SubtitleText.Text = Plural(ar.Count, "artist");
                ShowCards(ar);
                break;
            case "genres":
                TitleText.Text = "Genres";
                var ge = all.GroupBy(t => t.GenreName).OrderBy(g => g.Key, StringComparer.CurrentCultureIgnoreCase)
                    .Select(g => new CardVM { Kind = "genre", Arg = g.Key, Title = g.Key, Subtitle = Plural(g.Count(), "song"), ArtKey = g.First().ArtKey, ArtPath = g.First().ArtPath }).ToList();
                ShowCards(ge);
                break;
            case "songs":
                TitleText.Text = "Songs";
                ShowSongs(all);
                SubtitleText.Text = Plural(all.Count, "song");
                break;
            case "favorites":
                TitleText.Text = "Favorites";
                ShowSongs(all.Where(t => t.Favorite).ToList());
                SubtitleText.Text = Plural(_songs.Count, "song");
                break;
            default:
                if (v.StartsWith("playlist:"))
                {
                    var name = v[9..];
                    var pl = _lib.Playlists.FirstOrDefault(p => p.Name == name);
                    var map = all.GroupBy(t => t.Path, StringComparer.OrdinalIgnoreCase).ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);
                    var list = pl == null ? new List<Track>() : pl.Paths.Where(map.ContainsKey).Select(p => map[p]).ToList();
                    TitleText.Text = name;
                    ShowSongs(list);
                    SubtitleText.Text = Plural(list.Count, "song");
                }
                else if (v.StartsWith("album:") || v.StartsWith("artist:") || v.StartsWith("genre:"))
                {
                    int c = v.IndexOf(':');
                    var kind = v[..c]; var key = v[(c + 1)..];
                    var list = (kind switch
                    {
                        "album" => all.Where(t => t.AlbumKey == key),
                        "artist" => all.Where(t => t.ArtistName == key),
                        _ => all.Where(t => t.GenreName == key),
                    }).ToList();
                    if (list.Count == 0) { TitleText.Text = "Not found"; EmptyPanel.IsVisible = true; return; }
                    _detailKey = v;
                    TitleText.Text = kind switch { "album" => "Album", "artist" => "Artist", _ => "Genre" };
                    DetailTitle.Text = kind == "album" ? list[0].AlbumTitle : kind == "artist" ? key : key;
                    long ms = list.Sum(t => t.DurationMs);
                    DetailSub.Text = (kind == "album" ? list[0].ArtistName + " · " : "") + Plural(list.Count, "song") + " · " + Fmt.Time(ms);
                    DetailArt.DataContext = list[0];
                    DetailHeader.IsVisible = true;
                    ShowSongs(list);
                }
                break;
        }
    }

    static bool Matches(Track t, string q) =>
        t.Title.Contains(q, StringComparison.CurrentCultureIgnoreCase) || t.Artist.Contains(q, StringComparison.CurrentCultureIgnoreCase) ||
        t.AlbumArtist.Contains(q, StringComparison.CurrentCultureIgnoreCase) || t.Album.Contains(q, StringComparison.CurrentCultureIgnoreCase) ||
        t.Genre.Contains(q, StringComparison.CurrentCultureIgnoreCase);

    static IEnumerable<CardVM> AlbumCards(IEnumerable<Track> tracks) =>
        tracks.GroupBy(t => t.AlbumKey).Select(g => new CardVM
        {
            Kind = "album", Arg = g.Key, Title = g.First().AlbumTitle, Subtitle = g.First().ArtistName,
            ArtKey = g.First().ArtKey, ArtPath = g.First().ArtPath,
        });

    void ShowCards(IEnumerable<CardVM> cards)
    {
        GridRepeater.ItemsSource = cards.ToList();
        GridScroll.IsVisible = true;
        GridScroll.Offset = default;
    }

    void ShowSongs(List<Track> list)
    {
        _songs = list;
        SongList.ItemsSource = _songs;
        SongsPanel.IsVisible = true;
    }

    void OnCardClick(object? sender, RoutedEventArgs e)
    {
        if (e.Source is Button { DataContext: CardVM c })
            Navigate($"{c.Kind}:{c.Arg}");
    }

    // ---------- playback ----------
    void PlayList(List<Track> list, int idx)
    {
        if (idx < 0 || idx >= list.Count) return;
        _radio = false;
        _queue.Clear();
        foreach (var t in list) _queue.Add(t);
        PlayAt(idx);
    }

    void PlayAt(int i)
    {
        if (i < 0 || i >= _queue.Count) return;
        _qi = i;
        var t = _queue[i];
        if (!File.Exists(t.Path)) { SubtitleText.Text = "File not found: " + t.Path; return; }
        SetCurrent(t);
        _lastLen = t.DurationMs;
        DurationText.Text = Fmt.Time(t.DurationMs);
        SeekSlider.Value = 0;
        _engine.Open(t.Path);
        QueueList.ScrollIntoView(t);
        UpdatePlayState();

        if (t.Bitrate == 0 || t.SampleRate == 0)
        {
            var path = t.Path;
            Task.Run(() => { try { return Library.ReadTrack(path); } catch { return null; } }).ContinueWith(r =>
                Dispatcher.UIThread.Post(() =>
                {
                    var n = r.Result;
                    if (n == null) return;
                    t.Bitrate = n.Bitrate; t.SampleRate = n.SampleRate; t.BitDepth = n.BitDepth; t.Size = n.Size;
                    if (string.IsNullOrEmpty(t.Genre)) t.Genre = n.Genre;
                    if (_cur == t) ShowDetails(t);
                    _saveTimer.Stop(); _saveTimer.Start();
                }));
        }
    }

    void SetCurrent(Track? t)
    {
        if (_cur != null) _cur.IsPlaying = false;
        _cur = t;
        if (t != null) t.IsPlaying = true;
        MiniTitle.Text = t?.Title ?? "Nothing playing";
        MiniArtist.Text = t?.ArtistName ?? "";
        MiniArt.DataContext = t;
        MiniQuality.Text = t == null ? "" : QualityLabel(t);
        ShowDetails(t);
        UpdateAdvanced();
        if (_view == "playing") UpdatePlayingView();
    }

    // ---- Playing view: the current track's cover decoded at its native resolution (no thumbnail) ----
    int _playingToken;
    string? _playingArtKey;

    void ClearPlayingArt()
    {
        _playingToken++;
        _playingArtKey = null;
        var old = PlayingArt.Source as Avalonia.Media.Imaging.Bitmap;
        PlayingArt.Source = null;
        old?.Dispose();
    }

    void UpdatePlayingView()
    {
        var t = _cur;
        PlayingTitle.Text = t?.Title ?? "Nothing playing";
        PlayingSub.Text = t == null ? "" : $"{t.ArtistName} — {t.AlbumTitle}";
        if (t == null) { ClearPlayingArt(); PlayingRes.Text = ""; PlayingEmpty.IsVisible = true; return; }
        if (_playingArtKey == t.ArtKey && PlayingArt.Source != null) return; // same album, already loaded

        ClearPlayingArt();
        _playingArtKey = t.ArtKey;
        PlayingEmpty.IsVisible = true;
        PlayingRes.Text = "";
        int token = _playingToken;
        var path = t.Path;
        _ = Task.Run(() =>
        {
            try
            {
                var data = Library.ReadArt(path);
                if (data == null) return null;
                using var ms = new MemoryStream(data);
                return new Avalonia.Media.Imaging.Bitmap(ms); // full size, not downscaled
            }
            catch { return null; }
        }).ContinueWith(task =>
        {
            var bmp = task.Result;
            if (token != _playingToken) { bmp?.Dispose(); return; }
            PlayingArt.Source = bmp;
            PlayingEmpty.IsVisible = bmp == null;
            PlayingRes.Text = bmp == null ? "No album art" : $"{bmp.PixelSize.Width} × {bmp.PixelSize.Height} px · original";
        }, TaskScheduler.FromCurrentSynchronizationContext());
    }

    static string QualityLabel(Track t)
    {
        bool hi = t.SampleRate >= 88200 || t.BitDepth >= 24;
        var parts = new List<string>();
        if (t.BitDepth > 0) parts.Add($"{t.BitDepth}-bit");
        if (t.SampleRate > 0) parts.Add($"{t.SampleRate / 1000.0:0.#}kHz");
        var q = string.Join(" / ", parts);
        return hi ? $"Hi-Res {q}" : (q.Length > 0 ? $"{t.Format} {q}" : t.Format);
    }

    void OnTabQueue(object? s, RoutedEventArgs e) => SetTab(false);
    void OnTabAdv(object? s, RoutedEventArgs e) => SetTab(true);
    void OnAdvEq(object? s, RoutedEventArgs e) => Navigate("eq");
    void OnAdvOut(object? s, RoutedEventArgs e) => Navigate("output");

    void SetTab(bool adv)
    {
        AdvPanel.IsVisible = adv;
        QueueList.IsVisible = !adv;
        QueueHint.IsVisible = !adv && _queue.Count == 0;
        ClearBtn.IsVisible = !adv;
        TabQueue.Classes.Set("active", !adv);
        TabAdv.Classes.Set("active", adv);
        if (adv) UpdateAdvanced();
    }

    // Reflects whether anything alters the decoded signal (volume gain, EQ, vinyl beds).
    void UpdateAdvanced()
    {
        if (AdvPanel == null) return;
        var dsp = new List<string>();
        if (_set.Volume != 100) dsp.Add($"volume {_set.Volume}%");
        if (_set.EqOn) dsp.Add("equalizer");
        if (_set.Crackle > 0 || _set.Dust > 0) dsp.Add("vinyl FX");
        if (dsp.Count == 0) { PathStatus.Text = "UNALTERED SIGNAL PATH"; PathStatus.Foreground = Avalonia.Media.Brushes.LimeGreen; }
        else { PathStatus.Text = "DSP ACTIVE"; PathStatus.Foreground = Avalonia.Media.Brushes.Orange; }
        PathDetail.Text = (_cur != null ? QualityLabel(_cur) + " · " : "") + (dsp.Count == 0 ? "No gain, EQ or effects applied" : string.Join(", ", dsp));
        AdvEqName.Text = "10-Band Equalizer · " + (_set.EqOn ? "On" : "Off");
        AdvVolume.Text = $"Volume {_set.Volume}%";
        AdvOutput.Text = DeviceBox.SelectedItem as string ?? "System default output";
        DrawEqCurve();
    }

    void DrawEqCurve()
    {
        EqCurve.Children.Clear();
        double w = 260, h = 70;
        var pts = new Avalonia.Collections.AvaloniaList<Point>();
        for (int i = 0; i < 10; i++)
        {
            double v = _set.EqOn ? _set.Bands[i] : 0;
            pts.Add(new Point(i * w / 9, h / 2 - v / 12 * (h / 2 - 4)));
        }
        EqCurve.Children.Add(new Avalonia.Controls.Shapes.Polyline { Points = pts, Stroke = new Avalonia.Media.SolidColorBrush(Avalonia.Media.Color.Parse("#4d9bff")), StrokeThickness = 2 });
    }

    void ShowDetails(Track? t)
    {
        if (t == null) { DetFormat.Text = DetBitrate.Text = DetSample.Text = DetSize.Text = "—"; return; }
        DetFormat.Text = string.IsNullOrEmpty(t.Quality) ? (t.Format.Length > 0 ? t.Format : "—") : $"{t.Format} · {t.Quality}";
        DetBitrate.Text = t.Bitrate > 0 ? $"{t.Bitrate} kbps" : "—";
        DetSample.Text = t.SampleRate > 0 ? $"{t.SampleRate / 1000.0:0.#} kHz" + (t.BitDepth > 0 ? $" / {t.BitDepth}-bit" : "") : "—";
        DetSize.Text = Fmt.Size(t.Size);
    }

    void TogglePlay()
    {
        if (_engine.IsPlaying) { _engine.Pause(); }
        else if (_engine.HasMedia) _engine.Resume();
        else if (_queue.Count > 0) PlayAt(Math.Max(_qi, 0));
        else if (_songs.Count > 0) PlayList(_songs, 0);
        else if (_lib.Tracks.Count > 0) PlayList(_lib.Tracks, 0);
        UpdatePlayState();
    }

    void UpdatePlayState()
    {
        var s = _engine.IsPlaying ? "⏸" : "▶";
        PlayBtn.Content = s;
        MiniPlay.Content = s;
    }

    void Advance(bool auto)
    {
        if (_radio || _queue.Count == 0) return;
        int n;
        if (ShuffleBtn.IsChecked == true && _queue.Count > 1)
        {
            do n = _rng.Next(_queue.Count); while (n == _qi);
        }
        else
        {
            n = _qi + 1;
            if (n >= _queue.Count)
            {
                if (RepeatBtn.IsChecked == true) n = 0;
                else if (auto) { _engine.Stop(); SetCurrent(null); UpdatePlayState(); SeekSlider.Value = 0; return; }
                else return;
            }
        }
        PlayAt(n);
    }

    void Previous()
    {
        if (_radio || _queue.Count == 0) return;
        if (_engine.Time > 3000 || _qi <= 0) { if (_engine.HasMedia) _engine.Time = 0; return; }
        PlayAt(_qi - 1);
    }

    void PlayStation(int i)
    {
        var (id, name) = Stations[i];
        string? rec = null;
        if (RadioRecordToggle.IsChecked == true)
        {
            var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyMusic), "AURA Recordings");
            Directory.CreateDirectory(dir);
            rec = System.IO.Path.Combine(dir, $"{id}-{DateTime.Now:yyyyMMdd-HHmmss}.mp3");
        }
        _radio = true;
        SetCurrent(null);
        MiniTitle.Text = name;
        MiniArtist.Text = "SomaFM Radio";
        _lastLen = 0;
        DurationText.Text = "LIVE";
        _engine.OpenStream($"https://ice5.somafm.com/{id}-128-mp3", rec);
        RadioStatus.Text = rec == null ? $"Playing {name}" : $"Playing {name} — recording to {rec}";
        UpdatePlayState();
    }

    async void LoadDevices()
    {
        _devicesLoaded = true;
        try
        {
            _devices = (await _engine.GetOutputDevices()).ToList();
            _loading = true;
            DeviceBox.ItemsSource = _devices.Select(d => d.Name).ToList();
            DeviceBox.SelectedIndex = _devices.Count > 0 ? 0 : -1;
            _loading = false;
        }
        catch { _devicesLoaded = false; }
    }

    // ---------- keyboard ----------
    void OnKey(object? sender, KeyEventArgs e)
    {
        if (FocusManager?.GetFocusedElement() is TextBox) return;
        bool cmd = e.KeyModifiers.HasFlag(KeyModifiers.Meta) || e.KeyModifiers.HasFlag(KeyModifiers.Control);
        switch (e.Key)
        {
            case Key.Space: TogglePlay(); e.Handled = true; break;
            case Key.Left when !cmd && _engine.HasMedia && !_radio: _engine.Time = Math.Max(0, _engine.Time - 5000); e.Handled = true; break;
            case Key.Right when !cmd && _engine.HasMedia && !_radio: _engine.Time += 5000; e.Handled = true; break;
            case Key.Up when cmd: VolumeSlider.Value = Math.Min(200, VolumeSlider.Value + 5); e.Handled = true; break;
            case Key.Down when cmd: VolumeSlider.Value = Math.Max(0, VolumeSlider.Value - 5); e.Handled = true; break;
        }
    }

    // ---------- library actions ----------
    void Dirty()
    {
        _saveTimer.Stop();
        _saveTimer.Start();
    }

    async Task AddPaths(IEnumerable<string> files)
    {
        var list = files.ToList();
        SubtitleText.Text = $"Adding {Plural(list.Count, "file")}…";
        var progress = new Progress<int>(n => SubtitleText.Text = $"Reading tags… {n}/{list.Count}");
        int added = await _lib.AddAsync(list, progress);
        _lib.Save();
        Render();
        SubtitleText.Text = $"Added {Plural(added, "song")}.";
    }

    async void OnAddFiles(object? s, RoutedEventArgs e)
    {
        var res = await StorageProvider.OpenFilePickerAsync(new FilePickerOpenOptions { Title = "Add music files", AllowMultiple = true });
        var paths = res.Select(f => f.TryGetLocalPath()).Where(p => p != null && Library.AudioExtensions.Contains(System.IO.Path.GetExtension(p!))).Cast<string>().ToList();
        if (paths.Count > 0) await AddPaths(paths);
    }

    async void OnAddFolder(object? s, RoutedEventArgs e)
    {
        var res = await StorageProvider.OpenFolderPickerAsync(new FolderPickerOpenOptions { Title = "Add music folder", AllowMultiple = true });
        var files = new List<string>();
        foreach (var f in res)
            if (f.TryGetLocalPath() is { } p) files.AddRange(await Task.Run(() => Library.EnumerateAudio(p).ToList()));
        if (files.Count > 0) await AddPaths(files);
        else SubtitleText.Text = "No audio files found.";
    }

    async void OnOpenFile(object? s, RoutedEventArgs e)
    {
        var res = await StorageProvider.OpenFilePickerAsync(new FilePickerOpenOptions { Title = "Open & play", AllowMultiple = false });
        if (res.Count == 0 || res[0].TryGetLocalPath() is not { } p) return;
        Track t;
        try { t = Library.ReadTrack(p); } catch { return; }
        PlayList(new List<Track> { t }, 0);
    }

    async void OnExport(object? s, RoutedEventArgs e)
    {
        var f = await StorageProvider.SaveFilePickerAsync(new FilePickerSaveOptions { Title = "Export library", SuggestedFileName = "aura-library.json", DefaultExtension = "json" });
        if (f?.TryGetLocalPath() is { } p)
        {
            try { _lib.Export(p); SubtitleText.Text = "Library exported."; } catch (Exception ex) { SubtitleText.Text = "Export failed: " + ex.Message; }
        }
    }

    async void OnImport(object? s, RoutedEventArgs e)
    {
        var res = await StorageProvider.OpenFilePickerAsync(new FilePickerOpenOptions { Title = "Import library", AllowMultiple = false });
        if (res.Count == 0 || res[0].TryGetLocalPath() is not { } p) return;
        try
        {
            int n = _lib.Import(p);
            _lib.Save();
            Render();
            SubtitleText.Text = $"Imported {Plural(n, "song")}.";
        }
        catch (Exception ex) { SubtitleText.Text = "Import failed: " + ex.Message; }
    }

    void OnClear(object? s, RoutedEventArgs e)
    {
        _engine.Stop(); SetCurrent(null); _queue.Clear(); _qi = -1;
        _lib.Clear(); _lib.Save();
        UpdatePlayState();
        Render();
    }

    void OnShuffleAll(object? s, RoutedEventArgs e)
    {
        if (_lib.Tracks.Count == 0) return;
        ShuffleBtn.IsChecked = true;
        PlayList(_lib.Tracks, _rng.Next(_lib.Tracks.Count));
    }

    void OnDetailPlay(object? s, RoutedEventArgs e) => PlayList(_songs, 0);

    void OnDetailShuffle(object? s, RoutedEventArgs e)
    {
        if (_songs.Count == 0) return;
        ShuffleBtn.IsChecked = true;
        PlayList(_songs, _rng.Next(_songs.Count));
    }

    void OnClearQueue(object? s, RoutedEventArgs e)
    {
        _queue.Clear();
        _qi = -1;
    }

    // ---------- songs: favorites, context menu, playlists ----------
    void OnSongPointer(object? sender, PointerPressedEventArgs e)
    {
        if (e.Source is TextBlock { Tag: "heart", DataContext: Track t })
        {
            t.Favorite = !t.Favorite;
            Dirty();
            if (_view == "favorites") Render();
            e.Handled = true;
        }
    }

    void BuildSongMenu(System.ComponentModel.CancelEventArgs e)
    {
        var sel = SongList.SelectedItems?.Cast<Track>().ToList() ?? new();
        if (sel.Count == 0) { e.Cancel = true; return; }
        var m = SongList.ContextMenu!;
        m.Items.Clear();
        MenuItem Add(string h, Action a, ItemsControl? parent = null)
        {
            var mi = new MenuItem { Header = h };
            mi.Click += (_, _) => a();
            (parent ?? m).Items.Add(mi);
            return mi;
        }
        Add("Play", () => PlayList(sel, 0));
        Add("Play next", () => { int at = Math.Min(_qi + 1, _queue.Count); foreach (var t in sel) _queue.Insert(at++, t); });
        Add("Add to queue", () => { foreach (var t in sel) _queue.Add(t); });
        m.Items.Add(new Separator());
        bool allFav = sel.All(t => t.Favorite);
        Add(allFav ? "Remove from Favorites" : "Add to Favorites", () => { foreach (var t in sel) t.Favorite = !allFav; Dirty(); if (_view == "favorites") Render(); });

        var pls = new MenuItem { Header = "Add to playlist" };
        foreach (var p in _lib.Playlists)
        {
            var pl = p;
            Add(pl.Name, () => AddToPlaylist(pl, sel), pls);
        }
        Add("New playlist…", async () => await NewPlaylist(sel), pls);
        m.Items.Add(pls);

        if (_view.StartsWith("playlist:"))
        {
            var pl = _lib.Playlists.FirstOrDefault(p => p.Name == _view[9..]);
            if (pl != null)
                Add("Remove from playlist", () =>
                {
                    var set = sel.Select(t => t.Path).ToHashSet(StringComparer.OrdinalIgnoreCase);
                    pl.Paths.RemoveAll(set.Contains);
                    Dirty(); Render();
                });
        }
        m.Items.Add(new Separator());
        Add("Remove from library", () =>
        {
            _lib.RemoveTracks(sel);
            _lib.Save();
            Render();
        });
    }

    void AddToPlaylist(Playlist pl, List<Track> tracks)
    {
        foreach (var t in tracks)
            if (!pl.Paths.Contains(t.Path, StringComparer.OrdinalIgnoreCase)) pl.Paths.Add(t.Path);
        Dirty();
        if (_view == "playlist:" + pl.Name) Render();
    }

    async Task NewPlaylist(List<Track>? tracks)
    {
        var name = (await Prompt("New playlist", "Playlist name"))?.Trim();
        if (string.IsNullOrEmpty(name)) return;
        var pl = _lib.Playlists.FirstOrDefault(p => p.Name.Equals(name, StringComparison.CurrentCultureIgnoreCase));
        if (pl == null)
        {
            pl = new Playlist { Name = name };
            _lib.Playlists.Add(pl);
            BuildNav();
        }
        if (tracks != null) AddToPlaylist(pl, tracks);
        else { _lib.Save(); Navigate("playlist:" + pl.Name); }
    }

    Task<string?> Prompt(string title, string placeholder)
    {
        var box = new TextBox { PlaceholderText = placeholder, Width = 300 };
        var ok = new Button { Content = "Create", Classes = { "accent" }, IsDefault = true, Padding = new Thickness(16, 6) };
        var cancel = new Button { Content = "Cancel", Padding = new Thickness(16, 6) };
        var dlg = new Window
        {
            Title = title, SizeToContent = SizeToContent.WidthAndHeight, CanResize = false,
            WindowStartupLocation = WindowStartupLocation.CenterOwner,
            Content = new StackPanel
            {
                Margin = new Thickness(20), Spacing = 14,
                Children =
                {
                    new TextBlock { Text = title, FontSize = 16 }, box,
                    new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8, HorizontalAlignment = HorizontalAlignment.Right, Children = { cancel, ok } },
                },
            },
        };
        ok.Click += (_, _) => dlg.Close(box.Text);
        cancel.Click += (_, _) => dlg.Close(null);
        dlg.Opened += (_, _) => box.Focus();
        return dlg.ShowDialog<string?>(this);
    }
}
