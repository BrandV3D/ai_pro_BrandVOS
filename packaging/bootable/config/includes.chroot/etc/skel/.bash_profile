# On the first console, start Brand V OS. Other consoles (Ctrl+Alt+F2) give a normal terminal.
if [ -z "$WAYLAND_DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  exec /usr/local/bin/brandvos-session
fi
[ -f ~/.bashrc ] && . ~/.bashrc
