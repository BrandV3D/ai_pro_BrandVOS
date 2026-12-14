"use strict";

const STORAGE_KEY = "webbrew-state-v1";
// Present only in the WebBrew desktop app (see packaging/desktop/preload.js).
const DESKTOP = window.webbrewDesktop || null;
if (DESKTOP) {
  document.documentElement.dataset.desktop = DESKTOP.platform === "darwin" ? "mac" : "win";
  DESKTOP.onFullscreen((on) => document.documentElement.toggleAttribute("data-fullscreen", on));
}
const THEME_NAMES = ["standard", "future", "classic"];
const QUICK_LINK_DATA = [
  { name: "YouTube", url: "https://www.youtube.com/", icon: "▶" },
  { name: "Twitch", url: "https://www.twitch.tv/", icon: "▣" },
  { name: "Steam", url: "https://store.steampowered.com/", icon: "S" },
  { name: "Google", url: "https://www.google.com/", icon: "G" },
  { name: "SoundCloud", url: "https://soundcloud.com/", icon: "≋" },
  { name: "itch.io", url: "https://itch.io/", icon: "▰" },
  { name: "Spotify", url: "https://open.spotify.com/", icon: "◉" },
  { name: "Discord", url: "https://discord.com/app", icon: "◈" },
];
const HIRES_SITE_DATA = [
  { name: "AURA Hi-Fi", url: "https://aurahifimusic.com/", icon: "Au", kind: "Desktop player", tags: ["Bit-perfect", "macOS", "Windows"], description: "Home of the AURA and AURA HI FI desktop music players, built for bit-perfect playback." },
  { name: "24bit192", url: "https://24bit192.com/", icon: "24", kind: "Hi-res files + apps", tags: ["24/192 PCM", "DSD", "Vinyl"], description: "Hi-res music files and vinyl, plus a collection of audio apps including AURA Music and AURA HI FI." },
  { name: "SwordFox Dock", url: "https://www.swordfoxdock.com/", icon: "SF", kind: "App & game store", tags: ["Apps", "Games"], description: "Storefront for Frog Invasion Games titles and a download platform for 24bit192's audio apps." },
  { name: "Frog Invasion Games", url: "https://froginvasiongames.itch.io/", icon: "FI", kind: "itch.io page", tags: ["Apps", "Games", "itch.io"], description: "Frog Invasion Games' itch.io page, another download platform for its games and audio apps." },
  { name: "Qobuz", url: "https://www.qobuz.com/", icon: "Q", kind: "Streaming + store", tags: ["FLAC", "Up to 24/192"], description: "Hi-res streaming and downloads with deep liner notes and a strong jazz and classical catalog." },
  { name: "TIDAL", url: "https://tidal.com/", icon: "T", kind: "Streaming", tags: ["FLAC", "Up to 24/192"], description: "Lossless and hi-res streaming with a big mainstream catalog and editorial playlists." },
  { name: "NativeDSD", url: "https://www.nativedsd.com/", icon: "N", kind: "Download store", tags: ["DSD64–DSD512", "DXD"], description: "Audiophile downloads in native DSD and DXD, many recorded straight to high resolution." },
  { name: "HDtracks", url: "https://www.hdtracks.com/", icon: "H", kind: "Download store", tags: ["FLAC", "DSD"], description: "One of the longest-running hi-res download shops, with major-label remasters." },
  { name: "Presto Music", url: "https://www.prestomusic.com/", icon: "P", kind: "Store + streaming", tags: ["Classical", "Jazz", "Hi-res"], description: "A classical and jazz specialist with hi-res downloads and detailed recording info." },
  { name: "Apple Music", url: "https://music.apple.com/", icon: "A", kind: "Streaming", tags: ["ALAC", "Up to 24/192"], description: "Hi-res lossless included in the standard plan; turn it on in the app's audio settings." },
  { name: "Amazon Music", url: "https://music.amazon.com/", icon: "a", kind: "Streaming", tags: ["Ultra HD", "Up to 24/192"], description: "Ultra HD lossless tracks included with Amazon Music Unlimited." },
  { name: "Bandcamp", url: "https://bandcamp.com/", icon: "B", kind: "Download store", tags: ["FLAC", "Artist-direct"], description: "Buy straight from artists in lossless formats; some releases are offered in hi-res." },
  { name: "Linn Records", url: "https://www.linnrecords.com/", icon: "L", kind: "Label + store", tags: ["Studio Master", "24-bit"], description: "Studio Master downloads from Linn's own label and partner labels." },
  { name: "2L", url: "https://www.2l.no/", icon: "2", kind: "Label", tags: ["DXD", "DSD", "Test bench"], description: "Norwegian audiophile label known for its free hi-res test bench of sample tracks." },
  { name: "ProStudioMasters", url: "https://www.prostudiomasters.com/", icon: "M", kind: "Download store", tags: ["FLAC", "DSD"], description: "Hi-res downloads across rock, pop, jazz, and classical." },
  { name: "Acoustic Sounds", url: "https://store.acousticsounds.com/", icon: "◎", kind: "Store", tags: ["Super HiRez", "Vinyl"], description: "Audiophile vinyl and SACD shop with hi-res downloads." },
  { name: "Spotify", url: "https://open.spotify.com/", icon: "Sp", kind: "Streaming", tags: ["FLAC", "Up to 24/44.1"], description: "Lossless streaming for Premium subscribers, up to 24-bit/44.1 kHz." },
  { name: "Deezer", url: "https://www.deezer.com/", icon: "Dz", kind: "Streaming", tags: ["FLAC", "CD quality"], description: "Lossless FLAC streaming at CD quality, with a huge global catalog." },
  { name: "HIGHRESAUDIO", url: "https://www.highresaudio.com/", icon: "HR", kind: "Download store", tags: ["FLAC", "DSD"], description: "Berlin-based hi-res download store that checks its catalog for genuine high resolution." },
  { name: "eClassical", url: "https://www.eclassical.com/", icon: "eC", kind: "Download store", tags: ["Classical", "24-bit FLAC"], description: "Classical downloads from BIS and many other labels, often in 24-bit." },
  { name: "Blue Coast Records", url: "https://bluecoastrecords.com/", icon: "BC", kind: "Label + store", tags: ["DSD", "Acoustic"], description: "Intimate acoustic sessions recorded in DSD." },
  { name: "Channel Classics", url: "https://www.channelclassics.com/", icon: "CC", kind: "Label + store", tags: ["DSD", "Classical"], description: "Dutch classical label that records in DSD and sells hi-res downloads." },
  { name: "Chandos", url: "https://www.chandos.net/", icon: "Ch", kind: "Label + store", tags: ["Studio Master", "Classical"], description: "British classical label with 24-bit Studio Master downloads." },
  { name: "Hyperion Records", url: "https://www.hyperion-records.co.uk/", icon: "Hy", kind: "Label + store", tags: ["24-bit", "Classical"], description: "Celebrated classical catalog, with many albums in 24-bit." },
  { name: "PENTATONE", url: "https://www.pentatonemusic.com/", icon: "Pt", kind: "Label", tags: ["DSD", "Classical"], description: "Classical label known for its high-resolution DSD recordings." },
  { name: "Reference Recordings", url: "https://referencerecordings.com/", icon: "RR", kind: "Label + store", tags: ["HRx", "24/176.4"], description: "Audiophile label famous for its HRx 24-bit/176.4 kHz releases." },
  { name: "Sound Liaison", url: "https://www.soundliaison.com/", icon: "SL", kind: "Label + store", tags: ["DXD", "DSD"], description: "Dutch audiophile label offering each album in formats up to DXD and DSD." },
  { name: "Roon", url: "https://roon.app/", icon: "R", kind: "Player + library", tags: ["Bit-perfect", "Qobuz & TIDAL"], description: "Brings your own library, Qobuz, and TIDAL together with bit-perfect playback." },
];
const VIDEO_SITE_DATA = [
  { name: "Netflix", url: "https://www.netflix.com/", icon: "N", kind: "Streaming", tags: ["4K", "Dolby Vision", "Atmos"], description: "4K with Dolby Vision and Dolby Atmos on the Premium plan." },
  { name: "YouTube", url: "https://www.youtube.com/", icon: "▶", kind: "Free + Premium", tags: ["4K", "HDR"], description: "Huge library of free 4K and HDR video, from nature films to music videos." },
  { name: "Prime Video", url: "https://www.primevideo.com/", icon: "P", kind: "Streaming + rentals", tags: ["4K", "HDR10+", "Dolby Vision"], description: "Prime originals in 4K HDR, plus 4K rentals and purchases." },
  { name: "Disney+", url: "https://www.disneyplus.com/", icon: "D", kind: "Streaming", tags: ["4K", "Dolby Vision", "IMAX Enhanced"], description: "Disney, Pixar, Marvel, and Star Wars in 4K, with IMAX Enhanced on some Marvel titles." },
  { name: "HBO Max", url: "https://www.hbomax.com/", icon: "H", kind: "Streaming", tags: ["4K", "Dolby Vision", "Atmos"], description: "HBO series and Warner Bros. films; 4K is on the top plan." },
  { name: "Apple TV", url: "https://tv.apple.com/", icon: "A", kind: "Streaming + store", tags: ["4K", "Dolby Vision", "Atmos"], description: "Apple originals and a 4K movie store, with Dolby Vision and Atmos." },
  { name: "Paramount+", url: "https://www.paramountplus.com/", icon: "P+", kind: "Streaming", tags: ["4K", "Dolby Vision"], description: "Paramount films and series; 4K titles are on the higher-tier plan." },
  { name: "Peacock", url: "https://www.peacocktv.com/", icon: "Pk", kind: "Streaming", tags: ["4K", "HDR"], description: "NBCUniversal shows, films, and live sports, with select titles in 4K." },
  { name: "Fandango at Home", url: "https://athome.fandango.com/", icon: "F", kind: "Rent + buy", tags: ["4K UHD", "Dolby Vision"], description: "Formerly Vudu: rent or buy movies in 4K UHD, no subscription." },
  { name: "Plex", url: "https://www.plex.tv/", icon: "▸", kind: "Media server + free TV", tags: ["4K", "Your library"], description: "Stream your own 4K movie library at home, plus free movies and live channels." },
  { name: "Vimeo", url: "https://vimeo.com/", icon: "V", kind: "Creator video", tags: ["4K", "HDR"], description: "Short films and creator work, often uploaded in 4K." },
  { name: "Kaleidescape", url: "https://www.kaleidescape.com/", icon: "K", kind: "Movie store", tags: ["4K", "Lossless audio"], description: "Download 4K movies at near-disc quality for Kaleidescape home-theater players." },
  { name: "Hulu", url: "https://www.hulu.com/", icon: "Hu", kind: "Streaming", tags: ["4K", "HDR"], description: "Hulu originals and a deep TV library, with select titles in 4K." },
  { name: "YouTube TV", url: "https://tv.youtube.com/", icon: "YT", kind: "Live TV", tags: ["4K live sports"], description: "Live TV channels, with select sports in 4K through the 4K Plus add-on." },
  { name: "Fubo", url: "https://www.fubo.tv/", icon: "Fu", kind: "Live TV", tags: ["4K live sports"], description: "Sports-focused live TV that carries select games and events in 4K." },
  { name: "Movies Anywhere", url: "https://moviesanywhere.com/", icon: "MA", kind: "Digital library", tags: ["4K UHD", "Free"], description: "Keep movies bought from connected stores in one free library, in 4K where available." },
  { name: "Google TV", url: "https://tv.google/", icon: "G", kind: "Rent + buy", tags: ["4K UHD", "HDR"], description: "Rent or buy movies in 4K and pull your streaming apps together." },
  { name: "Rakuten TV", url: "https://www.rakuten.tv/", icon: "Rk", kind: "Rent + buy (Europe)", tags: ["4K", "HDR"], description: "European movie store with 4K HDR rentals, plus free channels." },
  { name: "CuriosityStream", url: "https://curiositystream.com/", icon: "Cs", kind: "Documentaries", tags: ["4K", "Nature & science"], description: "Science, nature, and history documentaries, many filmed in 4K." },
  { name: "MUBI", url: "https://mubi.com/", icon: "Mu", kind: "Curated cinema", tags: ["4K select films"], description: "A hand-picked film every day, with some titles in 4K." },
  { name: "Dailymotion", url: "https://www.dailymotion.com/", icon: "Dm", kind: "Free video", tags: ["4K uploads"], description: "Free video platform that supports 4K uploads." },
  { name: "Jellyfin", url: "https://jellyfin.org/", icon: "Jf", kind: "Media server (free)", tags: ["4K", "HDR", "Your library"], description: "Free, open-source media server for streaming your own 4K collection." },
  { name: "Emby", url: "https://emby.media/", icon: "Em", kind: "Media server", tags: ["4K", "Your library"], description: "Personal media server for your movies and shows, with 4K playback." },
  { name: "Infuse", url: "https://firecore.com/infuse", icon: "In", kind: "Video player (Apple)", tags: ["4K", "Dolby Vision", "Atmos"], description: "Polished player for Apple devices that plays 4K Dolby Vision files from your library or server." },
];
const SHIELD_TV_INFO = [
  { icon: "▣", title: "What it is", text: "NVIDIA SHIELD TV and SHIELD TV Pro are Android TV streaming boxes that play 4K HDR in Dolby Vision and HDR10, and pass Dolby Atmos through to your receiver or soundbar." },
  { icon: "✦", title: "AI upscaling", text: "SHIELD can upscale 720p and 1080p video to 4K. Turn it on under Settings → Device Preferences → Display & Sound → AI-Enhanced Upscaling." },
  { icon: "▶", title: "4K apps to install", text: "Get Netflix, YouTube, Prime Video, Disney+, HBO Max, Paramount+, Peacock, and Plex from the Google Play Store on the SHIELD." },
  { icon: "☕", title: "Install WebBrew on SHIELD", text: "Turn on Developer options (Settings → Device Preferences → About → select Build 7 times). Then either allow unknown sources for a file app such as Downloader and open the WebBrew APK with it, or turn on Network debugging and run adb connect <SHIELD-IP> followed by adb install WebBrew.apk from your computer." },
  { icon: "⌑", title: "Get the best picture", text: "Use a high-speed HDMI cable and a 4K HDR input on your TV, and set Display & Sound → Resolution to 4K. Streaming 4K needs a steady connection of about 25 Mbps or more; Ethernet is the most reliable." },
];
// Upcoming Steam games (as of December 2026). Release windows move, so cards link to Steam for current dates.
const GAME_CATEGORIES = [
  { id: "all", label: "All", steam: "https://store.steampowered.com/search/?filter=comingsoon" },
  { id: "popular", label: "Popular", steam: "https://store.steampowered.com/search/?filter=popularwishlist" },
  { id: "indie", label: "Indie", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=492" },
  { id: "action", label: "Action", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=19" },
  { id: "adventure", label: "Adventure", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=21" },
  { id: "rpg", label: "RPG", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=122" },
  { id: "strategy", label: "Strategy", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=9" },
  { id: "simulation", label: "Simulation", steam: "https://store.steampowered.com/search/?filter=comingsoon&tags=599" },
];
const GAME_DATA = [
  // Popular
  { name: "Fable", genre: "Playground Games' return to the fantasy world of Albion", tags: ["popular", "rpg", "action"], color: "art-gold", symbol: "F" },
  { name: "Resident Evil Veronica", genre: "Capcom's next survival-horror chapter", tags: ["popular", "action"], color: "", symbol: "R" },
  { name: "Tomb Raider: Legacy of Atlantis", genre: "Lara Croft goes looking for Atlantis", tags: ["popular", "adventure", "action"], color: "art-blue", symbol: "T" },
  { name: "Persona 4 Revival", genre: "A full remake of the beloved JRPG", tags: ["popular", "rpg"], color: "art-gold", symbol: "P" },
  { name: "Total War: Warhammer 40,000", genre: "Grand-scale battles in the grim far future", tags: ["popular", "strategy"], color: "art-purple", symbol: "W" },
  { name: "The Expanse: Osiris Reborn", genre: "Owlcat's action RPG set in The Expanse", tags: ["popular", "rpg", "action"], color: "art-blue", symbol: "X" },
  // Indie
  { name: "Witchbrook", genre: "A little magic, a lot of charm", tags: ["indie", "simulation"], color: "art-blue", symbol: "W" },
  { name: "Grave Seasons", genre: "A cozy farming sim with a murder mystery", tags: ["indie", "simulation"], color: "", symbol: "G" },
  { name: "Emberville", genre: "Build a cozy town together with friends", tags: ["indie", "simulation"], color: "art-purple", symbol: "E" },
  { name: "Friendship Breakers", genre: "Bring friends. Expect chaos.", tags: ["indie", "action"], color: "art-gold", symbol: "F" },
  { name: "Usual June", genre: "Finji's third-person action adventure", tags: ["indie", "adventure", "action"], color: "art-purple", symbol: "U" },
  { name: "My Arms Are Longer Now", genre: "A strange, stretchy adventure", tags: ["indie", "adventure"], color: "art-blue", symbol: "M" },
  { name: "Pony Island 2: Panda Circus", genre: "Puzzles, hacking, and a devilish circus", tags: ["indie", "adventure"], color: "", symbol: "P" },
  { name: "Sugarstar Academy", genre: "Deckbuilding meets tactics", tags: ["indie", "strategy"], color: "art-gold", symbol: "S" },
  // Action
  { name: "Stranger Than Heaven", genre: "Crime drama action from the Like a Dragon studio", tags: ["action", "adventure"], color: "art-gold", symbol: "S" },
  { name: "Gundam Rogue Orbit", genre: "Fast, heavy mech combat", tags: ["action"], color: "art-blue", symbol: "G" },
  { name: "ILL", genre: "First-person horror with brutal combat", tags: ["action"], color: "", symbol: "I" },
  // Adventure
  { name: "The War of the Worlds: Siberia", genre: "Survive the Martian invasion", tags: ["adventure"], color: "art-purple", symbol: "W" },
  // RPG
  { name: "Clockwork Revolution", genre: "inXile's steampunk RPG of time and rebellion", tags: ["rpg"], color: "art-gold", symbol: "C" },
  { name: "EXODUS", genre: "A sci-fi action RPG across the stars", tags: ["rpg", "action"], color: "art-blue", symbol: "X" },
  { name: "Warhammer 40,000: Dark Heresy", genre: "A narrative RPG in the Warhammer universe", tags: ["rpg"], color: "art-purple", symbol: "D" },
  // Strategy
  { name: "Game of Thrones: War for Westeros", genre: "Real-time strategy for the Iron Throne", tags: ["strategy"], color: "", symbol: "G" },
  { name: "Tropico 7", genre: "Rule your own island nation", tags: ["strategy", "simulation"], color: "art-gold", symbol: "T" },
  { name: "Mars Tactics", genre: "Turn-based tactics with destructible battlefields", tags: ["strategy", "indie"], color: "art-purple", symbol: "M" },
  { name: "Shadow of the Road", genre: "Turn-based strategy RPG", tags: ["strategy", "rpg", "indie"], color: "art-blue", symbol: "S" },
  // Simulation
  { name: "Chronicles: Medieval", genre: "A sprawling medieval sandbox", tags: ["simulation"], color: "", symbol: "C" },
  { name: "Sunkissed City", genre: "Life in a sunny seaside city", tags: ["simulation", "indie"], color: "art-gold", symbol: "S" },
  { name: "Regions", genre: "A city sim down to each citizen and car", tags: ["simulation"], color: "art-blue", symbol: "R" },
];
let homeGameFilter = "popular";
let loungeGameFilter = "all";

function gamesFor(filter) {
  return filter === "all" ? GAME_DATA : GAME_DATA.filter((game) => game.tags.includes(filter));
}

function categoryLabel(id) {
  return GAME_CATEGORIES.find((category) => category.id === id)?.label || id;
}

function createGameCard(game, linkText) {
  const card = document.createElement("article");
  card.className = "game-card";
  const art = document.createElement("div");
  art.className = `game-art ${game.color}`;
  const symbol = document.createElement("span");
  symbol.className = "game-symbol";
  symbol.textContent = game.symbol;
  const badge = document.createElement("span");
  badge.className = "steam-mark";
  badge.textContent = "STEAM";
  art.append(symbol, badge);
  const info = document.createElement("div");
  info.className = "game-info";
  const name = document.createElement("h3");
  name.textContent = game.name;
  const genre = document.createElement("p");
  genre.textContent = game.genre;
  const tags = document.createElement("div");
  tags.className = "game-tags";
  for (const tag of game.tags) {
    const chip = document.createElement("span");
    chip.textContent = categoryLabel(tag);
    tags.append(chip);
  }
  const link = document.createElement("a");
  link.href = `https://store.steampowered.com/search/?term=${encodeURIComponent(game.name)}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.innerHTML = `<span>${linkText}</span><span>↗</span>`;
  info.append(name, genre, tags, link);
  card.append(art, info);
  return card;
}

// Category chips (All, Popular, Indie, and genres) above a game grid.
function createGameFilters(active, onChange) {
  const row = document.createElement("div");
  row.className = "game-filters";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Game categories");
  for (const category of GAME_CATEGORIES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `game-filter${category.id === active ? " active" : ""}`;
    button.setAttribute("aria-pressed", String(category.id === active));
    const count = gamesFor(category.id).length;
    button.textContent = `${category.label} ${count}`;
    button.addEventListener("click", () => onChange(category.id));
    row.append(button);
  }
  return row;
}

function renderHomeGames() {
  const filters = document.getElementById("game-filters");
  filters.replaceChildren(createGameFilters(homeGameFilter, (id) => {
    homeGameFilter = id;
    renderHomeGames();
  }));
  const gameGrid = document.getElementById("game-grid");
  gameGrid.replaceChildren(...gamesFor(homeGameFilter).slice(0, 8).map((game) => createGameCard(game, "Check on Steam")));
  const more = document.getElementById("game-more");
  const total = gamesFor(homeGameFilter).length;
  more.textContent = total > 8 ? `See all ${total} ${categoryLabel(homeGameFilter).toLowerCase()} games in the Game lounge ↗` : "Open the Game lounge ↗";
}

const state = {
  theme: "future",
  bookmarks: [],
  history: [],
  tabs: [],
  activeTabId: null,
  view: "home",
};
const elements = {
  browser: document.getElementById("browser"),
  tabs: document.getElementById("tabs"),
  main: document.getElementById("main-content"),
  homePage: document.getElementById("home-page"),
  dynamicPage: document.getElementById("dynamic-page"),
  browserPage: document.getElementById("browser-page"),
  address: document.getElementById("address-input"),
  addressBookmark: document.getElementById("address-bookmark"),
  frame: document.getElementById("site-frame"),
  frameTitle: document.getElementById("frame-title"),
  openExternal: document.getElementById("open-external"),
  htmlFileInput: document.getElementById("html-file-input"),
  toastRegion: document.getElementById("toast-region"),
  menuPopover: document.getElementById("menu-popover"),
};

function readSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (THEME_NAMES.includes(saved.theme)) state.theme = saved.theme;
    if (Array.isArray(saved.bookmarks)) state.bookmarks = saved.bookmarks.filter(isSavedEntry);
    if (Array.isArray(saved.history)) state.history = saved.history.filter(isSavedEntry).slice(0, 100);
    if (Array.isArray(saved.tabs)) {
      state.tabs = saved.tabs.filter((tab) => tab && typeof tab.id === "string" && Array.isArray(tab.entries) && tab.entries.length);
    }
    if (state.tabs.length) {
      state.activeTabId = state.tabs.some((tab) => tab.id === saved.activeTabId) ? saved.activeTabId : state.tabs[0].id;
      state.tabs = state.tabs.map((tab) => ({
        id: tab.id,
        entries: tab.entries.filter((entry) => isSavedEntry(entry) && !isTemporaryUrl(entry.url)).slice(-50),
        index: Math.max(0, Math.min(Number.isInteger(tab.index) ? tab.index : 0, tab.entries.length - 1)),
      })).filter((tab) => tab.entries.length);
      if (!state.tabs.some((tab) => tab.id === state.activeTabId)) state.activeTabId = state.tabs[0]?.id || null;
    }
  } catch (error) {
    console.warn("WebBrew could not load its saved session.", error);
    state.bookmarks = [];
    state.history = [];
    state.tabs = [];
    state.activeTabId = null;
  }
}

// Files opened in the web/Android version live at blob: URLs that vanish when the page closes.
function isTemporaryUrl(url) {
  return /^blob:/i.test(url);
}

function isSavedEntry(entry) {
  return entry && typeof entry.title === "string" && typeof entry.url === "string";
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      bookmarks: state.bookmarks.slice(0, 100),
      history: state.history.slice(0, 100),
      activeTabId: state.activeTabId,
      tabs: state.tabs.slice(0, 12).map((tab) => ({ ...tab, entries: tab.entries.slice(-50) })),
    }));
    return true;
  } catch (error) {
    console.error("WebBrew could not save your session.", error);
    showToast("Your browser storage is unavailable. Changes may not be saved.");
    return false;
  }
}

function activeTab() {
  return state.tabs.find((tab) => tab.id === state.activeTabId) || null;
}

function activeEntry() {
  const tab = activeTab();
  return tab?.entries[tab.index] || null;
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  elements.toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3400);
}

function makeTabId() {
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeHomeEntry() {
  return { title: "WebBrew Home", url: "webbrew://home", icon: "☕" };
}

function createTab(entry = makeHomeEntry()) {
  if (state.tabs.length >= 12) {
    showToast("You’ve reached the 12-tab limit. Close a tab to make room.");
    return;
  }
  const tab = { id: makeTabId(), entries: [entry], index: 0 };
  state.tabs.push(tab);
  state.activeTabId = tab.id;
  state.view = entry.url === "webbrew://home" ? "home" : "browse";
  persist();
  render();
}

function closeTab(id, event) {
  event?.stopPropagation();
  const index = state.tabs.findIndex((tab) => tab.id === id);
  if (index < 0) return;
  state.tabs.splice(index, 1);
  if (!state.tabs.length) {
    createTab();
    return;
  }
  if (state.activeTabId === id) {
    state.activeTabId = state.tabs[Math.max(0, index - 1)].id;
    state.view = "browse";
  }
  persist();
  render();
}

function selectTab(id) {
  state.activeTabId = id;
  const entry = activeEntry();
  state.view = entry?.url === "webbrew://home" ? "home" : "browse";
  persist();
  render();
}

function setTheme(theme) {
  if (!THEME_NAMES.includes(theme)) return;
  state.theme = theme;
  persist();
  renderTheme();
  renderDynamicPage();
}

function renderTheme() {
  elements.browser.dataset.theme = state.theme;
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const selected = button.dataset.themeChoice === state.theme;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll(".theme-option").forEach((button) => {
    button.classList.toggle("active", button.dataset.themeChoice === state.theme);
  });
  const color = getComputedStyle(elements.browser).getPropertyValue("--chrome").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
}

function renderTabs() {
  elements.tabs.replaceChildren();
  for (const tab of state.tabs) {
    const entry = tab.entries[tab.index];
    if (!entry) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `tab${tab.id === state.activeTabId ? " active" : ""}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(tab.id === state.activeTabId));
    button.addEventListener("click", () => selectTab(tab.id));

    const favicon = document.createElement("span");
    favicon.className = "tab-favicon";
    if (entry.url === "webbrew://home") {
      const icon = document.createElement("img");
      icon.src = "./Icon/WebBrewIcon.png";
      icon.alt = "";
      favicon.append(icon);
    } else {
      favicon.textContent = entry.icon || "↗";
    }
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = entry.title;
    const close = document.createElement("span");
    close.className = "tab-close";
    close.setAttribute("role", "button");
    close.setAttribute("aria-label", `Close ${entry.title}`);
    close.textContent = "×";
    close.addEventListener("click", (event) => closeTab(tab.id, event));
    button.append(favicon, title, close);
    elements.tabs.append(button);
  }
}

function normalizeDestination(rawValue) {
  const value = rawValue.trim();
  if (!value) return null;
  if (DESKTOP && /^webbrew-local:\/\/files\//i.test(value)) {
    try {
      return new URL(value).href;
    } catch {
      showToast("That file address isn’t valid.");
      return null;
    }
  }
  if (/^file:/i.test(value)) {
    showToast(DESKTOP ? "Use Open HTML (Ctrl/⌘+O) to open a file from your computer." : "That address type isn’t supported.");
    return null;
  }
  if (/^(javascript|data|file|vbscript):/i.test(value)) {
    showToast("That address type isn’t supported.");
    return null;
  }
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      return url.href;
    } catch {
      showToast("Please enter a valid web address.");
      return null;
    }
  }
  if (/^(localhost|127(?:\.\d{1,3}){3})(:\d+)?([/?#]|$)/i.test(value)) return `http://${value}`;
  if (!/\s/.test(value) && /^[\w-]+(?:\.[\w-]+)+(?:[:/][^\s]*)?$/i.test(value)) return `https://${value}`;
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

function navigateTo(rawValue, title) {
  const url = normalizeDestination(rawValue);
  if (!url) return;
  const tab = activeTab();
  if (!tab) {
    createTab();
    navigateTo(url, title);
    return;
  }
  const parsed = new URL(url);
  const isFile = parsed.protocol === "webbrew-local:";
  const fileName = isFile ? decodeURIComponent(parsed.pathname.split("/").pop() || "") : "";
  const entry = {
    title: title || fileName || parsed.hostname.replace(/^www\./, ""),
    url,
    icon: isFile ? "▤" : parsed.hostname.slice(0, 1).toUpperCase(),
  };
  pushEntry(entry, true);
}

function pushEntry(entry, remember) {
  const tab = activeTab();
  if (!tab) {
    createTab();
    pushEntry(entry, remember);
    return;
  }
  tab.entries = tab.entries.slice(0, tab.index + 1);
  tab.entries.push(entry);
  tab.index = tab.entries.length - 1;
  state.view = "browse";
  if (remember) {
    state.history.unshift({ ...entry, visitedAt: Date.now() });
    state.history = state.history.slice(0, 100);
  }
  persist();
  render();
}

function isHtmlFile(file) {
  return Boolean(file) && (/\.x?html?$/i.test(file.name) || file.type === "text/html");
}

// Opens a local HTML document chosen with the picker or dropped on the window.
async function openHtmlFile(file) {
  if (!isHtmlFile(file)) {
    showToast("Choose an .html or .htm file.");
    return;
  }
  if (DESKTOP) {
    const url = await DESKTOP.fileUrlFor(file);
    if (url) {
      navigateTo(url, file.name);
      return;
    }
  }
  // Web and Android: show a private copy of the file. It isn't kept after WebBrew closes.
  pushEntry({ title: file.name, url: URL.createObjectURL(file), icon: "▤", fileName: file.name }, false);
  showToast("Opened a temporary copy. Relative images and styles may not load outside the desktop app.");
}

async function promptOpenHtml() {
  elements.menuPopover.hidden = true;
  if (DESKTOP) {
    const url = await DESKTOP.openFileDialog();
    if (url) navigateTo(url);
    return;
  }
  elements.htmlFileInput.value = "";
  elements.htmlFileInput.click();
}

function fileNameForEntry(entry) {
  const base = (entry.fileName || entry.title || "page").replace(/[\\/:*?"<>|]+/g, " ").trim() || "page";
  return /\.x?html?$/i.test(base) ? base : `${base}.html`;
}

async function saveCurrentPage() {
  const entry = activeEntry();
  if (state.view !== "browse" || !entry || entry.url === "webbrew://home") {
    showToast("Open a page or HTML file first, then save it.");
    return;
  }
  if (isTemporaryUrl(entry.url)) {
    const link = document.createElement("a");
    link.href = entry.url;
    link.download = fileNameForEntry(entry);
    link.click();
    showToast(`Saved ${link.download}.`);
    return;
  }
  if (DESKTOP) {
    const result = await DESKTOP.savePage(entry.url, entry.title);
    if (result?.ok) showToast(`Saved ${result.name}.`);
    else if (result && !result.canceled) showToast(result.message);
    return;
  }
  showToast("Saving web pages needs the WebBrew desktop app. Use “Open outside WebBrew”, then your browser’s Save Page.");
}

function navigateHistory(delta) {
  const tab = activeTab();
  if (!tab) return;
  const nextIndex = tab.index + delta;
  if (nextIndex < 0 || nextIndex >= tab.entries.length) return;
  tab.index = nextIndex;
  state.view = tab.entries[nextIndex].url === "webbrew://home" ? "home" : "browse";
  persist();
  render();
}

function navigateHome() {
  const tab = activeTab();
  if (!tab) return createTab();
  const current = activeEntry();
  if (current?.url !== "webbrew://home") {
    tab.entries = tab.entries.slice(0, tab.index + 1);
    tab.entries.push(makeHomeEntry());
    tab.index = tab.entries.length - 1;
    persist();
  }
  state.view = "home";
  render();
}

function isBookmarked(url) {
  return state.bookmarks.some((bookmark) => bookmark.url === url);
}

function toggleSiteBookmark(site) {
  addBookmark({ title: site.name, url: site.url, icon: site.icon });
}

function bookmarkAllSites(sites, label) {
  const missing = sites.filter((site) => !isBookmarked(site.url));
  if (!missing.length) {
    showToast(`All ${label} sites are already in your bookmarks.`);
    return;
  }
  const now = Date.now();
  state.bookmarks = [
    ...missing.map((site) => ({ title: site.name, url: site.url, icon: site.icon, savedAt: now })),
    ...state.bookmarks,
  ].slice(0, 100);
  persist();
  renderDynamicPage();
  updateBookmarkButton();
  showToast(`Added ${missing.length} ${label} site${missing.length === 1 ? "" : "s"} to your bookmarks.`);
}

function addBookmark(entry = activeEntry()) {
  if (!entry || entry.url === "webbrew://home") {
    showToast("Open a website first to save it as a bookmark.");
    return;
  }
  if (isTemporaryUrl(entry.url)) {
    showToast("Files opened here are temporary, so they can’t be bookmarked. Use Save HTML to keep a copy.");
    return;
  }
  const existing = state.bookmarks.findIndex((bookmark) => bookmark.url === entry.url);
  if (existing >= 0) {
    state.bookmarks.splice(existing, 1);
    showToast("Removed from your bookmarks.");
  } else {
    state.bookmarks.unshift({ title: entry.title, url: entry.url, icon: entry.icon || "↗", savedAt: Date.now() });
    state.bookmarks = state.bookmarks.slice(0, 100);
    showToast("Saved to your bookmarks.");
  }
  persist();
  renderDynamicPage();
  updateBookmarkButton();
}

function updateBookmarkButton() {
  const entry = activeEntry();
  const saved = Boolean(entry && state.bookmarks.some((bookmark) => bookmark.url === entry.url));
  elements.addressBookmark.classList.toggle("saved", saved);
  elements.addressBookmark.textContent = saved ? "★" : "☆";
  elements.addressBookmark.setAttribute("aria-label", saved ? "Remove bookmark" : "Bookmark this page");
  elements.address.value = entry?.url === "webbrew://home" ? "" : entry?.url || "";
  renderBookmarkBar();
  renderTitlebarUrl(entry);
}

// Shows where you are in the window's top row, and names the window after the page.
function renderTitlebarUrl(entry) {
  let url = "webbrew://home";
  let icon = "☕";
  let title = "WebBrew";
  if (state.view === "browse" && entry && entry.url !== "webbrew://home") {
    url = entry.url.startsWith("webbrew-local://files/") ? decodeURIComponent(entry.url.replace("webbrew-local://files", "file://")) : entry.url;
    icon = /^https:/i.test(entry.url) ? "🔒" : /^webbrew-local:|^blob:/i.test(entry.url) ? "▤" : "ⓘ";
    title = `${entry.title} — WebBrew`;
  } else if (state.view !== "home") {
    url = `webbrew://${state.view}`;
  }
  document.getElementById("titlebar-url-text").textContent = url;
  document.getElementById("titlebar-url-icon").textContent = icon;
  document.getElementById("titlebar-url").title = `${url}\nClick to edit this address`;
  document.title = title;
}

// The bookmarks bar under the shortcut row: one click opens a saved page.
function renderBookmarkBar() {
  const bar = document.getElementById("bookmark-bar");
  bar.replaceChildren();
  if (!state.bookmarks.length) {
    const hint = document.createElement("span");
    hint.className = "bookmark-bar-hint";
    hint.textContent = "☆ Bookmark a page with the star in the address bar to add it here.";
    bar.append(hint);
    return;
  }
  for (const bookmark of state.bookmarks) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bookmark-chip";
    button.title = `${bookmark.title}\n${bookmark.url}`;
    const icon = document.createElement("span");
    icon.className = "bookmark-chip-icon";
    icon.textContent = bookmark.icon || "★";
    const label = document.createElement("span");
    label.className = "bookmark-chip-label";
    label.textContent = bookmark.title;
    button.append(icon, label);
    button.addEventListener("click", () => navigateTo(bookmark.url, bookmark.title));
    bar.append(button);
  }
  const all = document.createElement("button");
  all.type = "button";
  all.className = "bookmark-chip bookmark-chip-all";
  all.textContent = "All bookmarks ›";
  all.addEventListener("click", () => setView("bookmarks"));
  bar.append(all);
}

function renderHome() {
  renderHomeGames();

  renderSiteQuickLinks(document.getElementById("hires-quick-links"), HIRES_SITE_DATA);
  renderSiteQuickLinks(document.getElementById("video-quick-links"), VIDEO_SITE_DATA);

  const quickLinks = document.getElementById("quick-links");
  quickLinks.replaceChildren();
  for (const site of QUICK_LINK_DATA) {
    const button = document.createElement("button");
    button.className = "quick-link";
    button.type = "button";
    button.addEventListener("click", () => navigateTo(site.url, site.name));
    const icon = document.createElement("span");
    icon.className = "quick-link-icon";
    icon.textContent = site.icon;
    const label = document.createElement("span");
    label.textContent = site.name;
    button.append(icon, label);
    quickLinks.append(button);
  }
}

// ----- Page viewing -----
// In the desktop app, websites load in a real built-in browser view (<webview>), so sites that refuse
// to be embedded still work. Local HTML files and the web/Android versions use the sandboxed frame.
const siteView = createSiteView();
let siteViewUrl = "";
let siteViewLoadPending = false;

function createSiteView() {
  if (!DESKTOP) return null;
  const view = document.createElement("webview");
  view.id = "site-view";
  view.setAttribute("allowpopups", "");
  view.hidden = true;
  elements.frame.after(view);
  // Follow the page as you browse: new pages become history entries, and titles update the tab.
  const followNavigation = (url) => {
    if (!/^https?:/i.test(url)) return;
    const entry = activeEntry();
    const wasOurLoad = siteViewLoadPending;
    siteViewLoadPending = false;
    siteViewUrl = url;
    if (!entry || state.view !== "browse" || entry.url === url) return;
    if (wasOurLoad) {
      // A redirect of a page WebBrew asked for: keep one history entry, with the final address.
      entry.url = url;
      persist();
      updateBookmarkButton();
      return;
    }
    const parsed = new URL(url);
    pushEntry({ title: parsed.hostname.replace(/^www\./, ""), url, icon: parsed.hostname.replace(/^www\./, "").slice(0, 1).toUpperCase() }, true);
  };
  view.addEventListener("did-navigate", (event) => followNavigation(event.url));
  view.addEventListener("did-navigate-in-page", (event) => event.isMainFrame && followNavigation(event.url));
  view.addEventListener("page-title-updated", (event) => {
    const entry = activeEntry();
    if (!entry || entry.url !== siteViewUrl || !event.title) return;
    entry.title = event.title;
    if (state.history[0]?.url === entry.url) state.history[0].title = event.title;
    elements.frameTitle.textContent = event.title;
    persist();
    renderTabs();
    renderTitlebarUrl(entry);
  });
  return view;
}

function usesSiteView(entry) {
  return Boolean(siteView) && /^https?:/i.test(entry.url);
}

function showPageInView(entry) {
  const inView = usesSiteView(entry);
  elements.frame.hidden = inView;
  document.getElementById("frame-warning").hidden = inView;
  if (siteView) siteView.hidden = !inView;
  if (inView) {
    if (siteViewUrl !== entry.url) {
      siteViewUrl = entry.url;
      siteViewLoadPending = true;
      siteView.src = entry.url;
    }
  } else if (elements.frame.src !== entry.url) {
    elements.frame.src = entry.url;
  }
}

function reloadCurrentPage() {
  const entry = activeEntry();
  if (state.view !== "browse" || !entry) {
    showToast("You’re already at your WebBrew home.");
    return;
  }
  if (usesSiteView(entry)) siteView.reload();
  else elements.frame.src = entry.url;
}

function openOutside(url) {
  if (DESKTOP) DESKTOP.openExternal(url);
  else window.open(url, "_blank", "noopener,noreferrer");
}

function renderSiteQuickLinks(container, sites) {
  container.replaceChildren();
  for (const site of sites.slice(0, 6)) {
    const button = document.createElement("button");
    button.className = "quick-link";
    button.type = "button";
    button.title = `${site.name} · ${site.kind}`;
    button.addEventListener("click", () => navigateTo(site.url, site.name));
    const icon = document.createElement("span");
    icon.className = "quick-link-icon";
    icon.textContent = site.icon;
    const label = document.createElement("span");
    label.textContent = site.name;
    button.append(icon, label);
    container.append(button);
  }
}

function renderDynamicPage() {
  elements.dynamicPage.replaceChildren();
  elements.dynamicPage.hidden = true;
  elements.homePage.hidden = true;
  elements.browserPage.hidden = true;

  if (state.view === "home") {
    elements.homePage.hidden = false;
    return;
  }
  if (state.view === "browse") {
    const entry = activeEntry();
    if (!entry || entry.url === "webbrew://home") {
      state.view = "home";
      elements.homePage.hidden = false;
      return;
    }
    elements.browserPage.hidden = false;
    elements.frameTitle.textContent = entry.title;
    showPageInView(entry);
    const external = /^https?:/i.test(entry.url);
    elements.openExternal.hidden = !external;
    elements.openExternal.onclick = () => openOutside(entry.url);
    return;
  }

  elements.dynamicPage.hidden = false;
  const config = {
    history: { eyebrow: "YOUR RECENT STOPS", title: "Browsing history", description: "Pick up where you left off. This list is saved on this device." },
    bookmarks: { eyebrow: "SAVED FOR LATER", title: "Your bookmarks", description: "The pages you’ve kept close, ready whenever you are." },
    cache: { eyebrow: "A LITTLE HOUSEKEEPING", title: "Offline cache", description: "Manage WebBrew’s offline app files. This does not clear your browser’s general cache." },
    hires: { eyebrow: "EVERY LAST DETAIL", title: "Hi-Res Music", description: "Streaming services and stores for lossless and high-resolution audio. Save any of them to your bookmarks." },
    video: { eyebrow: "PICTURE PERFECT", title: "Video Streaming", description: "Where to stream in 4K, plus tips for watching on an NVIDIA SHIELD TV. Save any of them to your bookmarks." },
    games: { eyebrow: "PRESS PLAY", title: "Game lounge", description: "Upcoming Steam games by category: popular picks, indies, and the big genres." },
    settings: { eyebrow: "MAKE IT YOURS", title: "Settings", description: "A few thoughtful touches for the way you like to browse." },
  }[state.view] || { eyebrow: "WEBBREW", title: "Your space", description: "" };

  const heading = document.createElement("div");
  heading.className = "page-heading";
  const copy = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = config.eyebrow;
  const title = document.createElement("h1");
  title.textContent = config.title;
  const description = document.createElement("p");
  description.textContent = config.description;
  copy.append(eyebrow, title, description);
  heading.append(copy);
  elements.dynamicPage.append(heading);

  if (state.view === "history") renderSavedList(elements.dynamicPage, state.history, "◷", true);
  else if (state.view === "bookmarks") renderSavedList(elements.dynamicPage, state.bookmarks, "★", false);
  else if (state.view === "cache") renderCachePage(elements.dynamicPage);
  else if (state.view === "hires") renderHiresPage(elements.dynamicPage);
  else if (state.view === "video") renderVideoPage(elements.dynamicPage);
  else if (state.view === "games") renderGamesPage(elements.dynamicPage);
  else if (state.view === "settings") renderSettingsPage(elements.dynamicPage);
}

function renderSavedList(container, entries, icon, showDate) {
  if (!entries.length) {
    container.append(createEmptyState(icon, "Nothing here just yet", "When you visit and save a few places, they’ll show up here."));
    return;
  }
  const list = document.createElement("div");
  list.className = "list-panel";
  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = "list-item";
    const mark = document.createElement("span");
    mark.className = "list-item-icon";
    mark.textContent = entry.icon || icon;
    const copy = document.createElement("div");
    copy.className = "list-item-copy";
    const name = document.createElement("strong");
    name.textContent = entry.title;
    const url = document.createElement("span");
    url.textContent = entry.url;
    copy.append(name, url);
    if (showDate && entry.visitedAt) {
      const date = document.createElement("span");
      date.textContent = new Date(entry.visitedAt).toLocaleString();
      copy.append(date);
    }
    const actions = document.createElement("div");
    actions.className = "list-item-actions";
    const open = document.createElement("button");
    open.className = "row-action";
    open.type = "button";
    open.textContent = "Open";
    open.addEventListener("click", () => navigateTo(entry.url, entry.title));
    actions.append(open);
    if (!showDate) {
      const remove = document.createElement("button");
      remove.className = "row-action";
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        state.bookmarks = state.bookmarks.filter((bookmark) => bookmark.url !== entry.url);
        persist();
        renderDynamicPage();
        updateBookmarkButton();
        showToast("Bookmark removed.");
      });
      actions.append(remove);
    }
    row.append(mark, copy, actions);
    list.append(row);
  }
  container.append(list);
  if (showDate) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "utility-button";
    clear.textContent = "Clear history";
    clear.addEventListener("click", () => {
      state.history = [];
      persist();
      renderDynamicPage();
      showToast("Browsing history cleared.");
    });
    container.append(clear);
  }
}

function createEmptyState(icon, titleText, descriptionText) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  const mark = document.createElement("div");
  mark.className = "empty-icon";
  mark.textContent = icon;
  const title = document.createElement("h2");
  title.textContent = titleText;
  const description = document.createElement("p");
  description.textContent = descriptionText;
  empty.append(mark, title, description);
  return empty;
}

function renderCachePage(container) {
  const card = document.createElement("section");
  card.className = "settings-card";
  const icon = document.createElement("span");
  icon.textContent = "▤";
  const title = document.createElement("h2");
  title.textContent = "WebBrew offline files";
  const description = document.createElement("p");
  description.textContent = "Only the files used to load this WebBrew home screen are stored for offline use. Your regular browser cache is managed by your browser or device settings.";
  const readout = document.createElement("div");
  readout.className = "storage-readout";
  readout.textContent = "Checking stored files…";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "utility-button";
  clear.textContent = "Clear WebBrew offline files";
  clear.addEventListener("click", async () => {
    if (!("caches" in window)) {
      showToast("This browser does not support offline file storage.");
      return;
    }
    try {
      const names = await caches.keys();
      const appCaches = names.filter((name) => name.startsWith("webbrew-shell-"));
      await Promise.all(appCaches.map((name) => caches.delete(name)));
      readout.textContent = "WebBrew offline files cleared.";
      showToast("WebBrew offline files cleared. Reload to store them again.");
    } catch (error) {
      console.error("WebBrew could not clear offline files.", error);
      showToast("Could not clear offline files. Check your browser permissions.");
    }
  });
  card.append(icon, title, description, readout, clear);
  container.append(card);
  if (navigator.storage?.estimate) {
    navigator.storage.estimate().then(({ usage = 0 }) => {
      readout.textContent = `Approximate storage used by this site: ${(usage / 1024).toFixed(0)} KB.`;
    }).catch((error) => {
      console.warn("WebBrew could not estimate stored data.", error);
      readout.textContent = "Storage usage is not available in this browser.";
    });
  } else readout.textContent = "Storage estimates are not available in this browser.";
}

function renderSettingsPage(container) {
  const grid = document.createElement("div");
  grid.className = "settings-grid";
  const themeCard = document.createElement("section");
  themeCard.className = "settings-card";
  const themeIcon = document.createElement("span");
  themeIcon.textContent = "◐";
  const themeTitle = document.createElement("h2");
  themeTitle.textContent = "Set the mood";
  const themeDescription = document.createElement("p");
  themeDescription.textContent = "Choose a look for your WebBrew space.";
  const options = document.createElement("div");
  options.className = "theme-options";
  for (const theme of THEME_NAMES) {
    const button = document.createElement("button");
    button.className = "theme-option";
    button.type = "button";
    button.dataset.themeChoice = theme;
    button.textContent = theme[0].toUpperCase() + theme.slice(1);
    button.addEventListener("click", () => setTheme(theme));
    options.append(button);
  }
  themeCard.append(themeIcon, themeTitle, themeDescription, options);

  const accountCard = document.createElement("section");
  accountCard.className = "settings-card";
  const accountIcon = document.createElement("span");
  accountIcon.textContent = "G";
  const accountTitle = document.createElement("h2");
  accountTitle.textContent = "Your Google account";
  const accountText = document.createElement("p");
  accountText.textContent = DESKTOP
    ? (googleSignedIn
      ? "You’re signed in to Google in WebBrew. Google sites you open here use this account."
      : "Sign in to Google right here in WebBrew. Your sign-in stays on this computer.")
    : "Signing in inside WebBrew needs the desktop app. Here, Google’s sign-in opens in your regular browser.";
  const accountLink = document.createElement("button");
  accountLink.type = "button";
  accountLink.className = "utility-button";
  accountLink.textContent = DESKTOP ? (googleSignedIn ? "Sign out of Google" : "Sign in with Google") : "Open Google sign-in ↗";
  accountLink.addEventListener("click", async () => {
    await handleGoogleButton();
    renderDynamicPage();
  });
  accountCard.append(accountIcon, accountTitle, accountText, accountLink);

  const privacyCard = document.createElement("section");
  privacyCard.className = "settings-card";
  const privacyIcon = document.createElement("span");
  privacyIcon.textContent = "⌑";
  const privacyTitle = document.createElement("h2");
  privacyTitle.textContent = "Your data stays yours";
  const privacyText = document.createElement("p");
  privacyText.textContent = "Bookmarks, theme, recent pages, and open tabs are stored locally on this device. WebBrew doesn’t sync them to an account, even when you’re signed in to Google.";
  privacyCard.append(privacyIcon, privacyTitle, privacyText);

  grid.append(themeCard, accountCard, privacyCard);
  container.append(grid);
  renderTheme();
}

function renderHiresPage(container) {
  renderSiteCatalog(container, HIRES_SITE_DATA, "hi-res music", "Formats and maximum resolutions vary by album, plan, and region. Most of these sites block in-app previews, so use “New window” if a page stays blank.");
}

function renderVideoPage(container) {
  renderSiteCatalog(container, VIDEO_SITE_DATA, "4K video", "4K, HDR, and Dolby Vision depend on your plan, device, and region. Streaming sites block in-app previews and protected playback, so use “New window” or the service's own app.");

  const heading = document.createElement("div");
  heading.className = "section-heading shield-heading";
  const copy = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "ON THE BIG SCREEN";
  const title = document.createElement("h2");
  title.textContent = "NVIDIA SHIELD TV (Android TV)";
  copy.append(eyebrow, title);
  const support = document.createElement("a");
  support.className = "text-link";
  support.href = "https://www.nvidia.com/en-us/shield/support/";
  support.target = "_blank";
  support.rel = "noopener noreferrer";
  support.textContent = "SHIELD support ↗";
  heading.append(copy, support);

  const grid = document.createElement("div");
  grid.className = "settings-grid";
  for (const item of SHIELD_TV_INFO) {
    const card = document.createElement("section");
    card.className = "settings-card";
    const icon = document.createElement("span");
    icon.textContent = item.icon;
    const cardTitle = document.createElement("h2");
    cardTitle.textContent = item.title;
    const text = document.createElement("p");
    text.textContent = item.text;
    card.append(icon, cardTitle, text);
    grid.append(card);
  }
  container.append(heading, grid);
}

function renderSiteCatalog(container, sites, label, noteText) {
  const toolbar = document.createElement("div");
  toolbar.className = "hires-toolbar";
  const saveAll = document.createElement("button");
  saveAll.type = "button";
  saveAll.className = "utility-button";
  saveAll.textContent = `★ Bookmark all ${label} sites`;
  saveAll.addEventListener("click", () => bookmarkAllSites(sites, label));
  toolbar.append(saveAll);

  const grid = document.createElement("div");
  grid.className = "hires-grid";
  for (const site of sites) {
    const card = document.createElement("article");
    card.className = "hires-card";
    const top = document.createElement("div");
    top.className = "hires-card-top";
    const icon = document.createElement("span");
    icon.className = "list-item-icon";
    icon.textContent = site.icon;
    const heading = document.createElement("div");
    heading.className = "list-item-copy";
    const name = document.createElement("h2");
    name.textContent = site.name;
    const kind = document.createElement("span");
    kind.textContent = site.kind;
    heading.append(name, kind);
    top.append(icon, heading);

    const description = document.createElement("p");
    description.textContent = site.description;
    const tags = document.createElement("div");
    tags.className = "hires-tags";
    for (const tagText of site.tags) {
      const tag = document.createElement("span");
      tag.textContent = tagText;
      tags.append(tag);
    }

    const actions = document.createElement("div");
    actions.className = "hires-actions";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "row-action";
    open.textContent = "Open";
    open.addEventListener("click", () => navigateTo(site.url, site.name));
    const external = document.createElement("a");
    external.className = "row-action";
    external.href = site.url;
    external.target = "_blank";
    external.rel = "noopener noreferrer";
    external.textContent = "New window ↗";
    const saved = isBookmarked(site.url);
    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = `row-action${saved ? " saved" : ""}`;
    bookmark.textContent = saved ? "★ Saved" : "☆ Bookmark";
    bookmark.setAttribute("aria-pressed", String(saved));
    bookmark.setAttribute("aria-label", `${saved ? "Remove" : "Add"} ${site.name} ${saved ? "from" : "to"} bookmarks`);
    bookmark.addEventListener("click", () => toggleSiteBookmark(site));
    actions.append(open, external, bookmark);

    card.append(top, description, tags, actions);
    grid.append(card);
  }
  const note = document.createElement("p");
  note.className = "game-disclaimer";
  note.textContent = noteText;
  container.append(toolbar, grid, note);
}

function renderGamesPage(container) {
  const category = GAME_CATEGORIES.find((item) => item.id === loungeGameFilter) || GAME_CATEGORIES[0];
  const filters = createGameFilters(category.id, (id) => {
    loungeGameFilter = id;
    renderDynamicPage();
  });
  const gameSection = document.createElement("div");
  gameSection.className = "game-grid";
  gameSection.append(...gamesFor(category.id).map((game) => createGameCard(game, "Find on Steam")));
  const disclaimer = document.createElement("p");
  disclaimer.className = "game-disclaimer";
  disclaimer.textContent = "Upcoming games as of December 2026. Release dates change often, so check each game’s Steam page for the latest.";
  const browse = document.createElement("a");
  browse.href = category.steam;
  browse.target = "_blank";
  browse.rel = "noopener noreferrer";
  browse.className = "utility-button";
  browse.textContent = category.id === "all" ? "Browse all upcoming games on Steam ↗" : `Browse upcoming ${category.label.toLowerCase()} games on Steam ↗`;
  container.append(filters, gameSection, disclaimer, browse);
}

function render() {
  renderTabs();
  renderTheme();
  renderDynamicPage();
  updateBookmarkButton();
  document.querySelectorAll("[data-view]").forEach((button) => {
    const active = button.dataset.view === state.view;
    const isNavButton = button.classList.contains("shortcut-chip");
    button.classList.toggle("active", active && isNavButton);
    if (isNavButton) {
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  document.getElementById("back-button").disabled = !activeTab() || activeTab().index <= 0;
  document.getElementById("forward-button").disabled = !activeTab() || activeTab().index >= activeTab().entries.length - 1;
  document.getElementById("back-button").style.opacity = document.getElementById("back-button").disabled ? ".4" : "1";
  document.getElementById("forward-button").style.opacity = document.getElementById("forward-button").disabled ? ".4" : "1";
}

function setView(view) {
  state.view = view;
  elements.menuPopover.hidden = true;
  render();
  elements.main.scrollTop = 0;
}

function handleSearch(form, input) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (value) navigateTo(value);
  });
}

document.getElementById("address-form").addEventListener("submit", (event) => {
  event.preventDefault();
  navigateTo(elements.address.value);
});
handleSearch(document.getElementById("hero-search-form"), document.getElementById("hero-search-input"));
document.getElementById("new-tab").addEventListener("click", () => createTab());
document.getElementById("back-button").addEventListener("click", () => navigateHistory(-1));
document.getElementById("forward-button").addEventListener("click", () => navigateHistory(1));
document.getElementById("home-button").addEventListener("click", navigateHome);
document.getElementById("brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  navigateHome();
});
document.getElementById("reload-button").addEventListener("click", reloadCurrentPage);
elements.addressBookmark.addEventListener("click", () => addBookmark());
document.getElementById("titlebar-url").addEventListener("click", () => {
  elements.address.focus();
  elements.address.select();
});
document.querySelectorAll("[data-action='open-html']").forEach((button) => button.addEventListener("click", promptOpenHtml));
document.getElementById("save-page").addEventListener("click", saveCurrentPage);
document.querySelector("[data-action='save-page']").addEventListener("click", () => {
  elements.menuPopover.hidden = true;
  saveCurrentPage();
});
elements.htmlFileInput.addEventListener("change", () => {
  const [file] = elements.htmlFileInput.files;
  if (file) openHtmlFile(file);
});
document.addEventListener("dragover", (event) => {
  if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
});
document.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  event.preventDefault();
  openHtmlFile(file);
});
if (DESKTOP) {
  DESKTOP.onOpenUrl((url, title, newTab) => {
    if (newTab && state.tabs.length < 12) createTab();
    navigateTo(url, title);
  });
  DESKTOP.onSaveCurrent(saveCurrentPage);
}
let googleSignedIn = false;

function renderGoogleStatus() {
  const button = document.getElementById("google-login");
  button.querySelector(".google-label").textContent = googleSignedIn ? "Signed in with Google" : "Continue with Google";
  button.classList.toggle("signed-in", googleSignedIn);
  button.title = googleSignedIn ? "Signed in to Google in WebBrew. Click to sign out." : "Sign in to Google in WebBrew";
}

async function handleGoogleButton() {
  if (!DESKTOP) {
    // Google doesn't allow its sign-in page inside another page, so the web and Android versions open it separately.
    window.open("https://accounts.google.com/", "_blank", "noopener,noreferrer");
    showToast("Google sign-in opened in your browser. Signing in inside WebBrew needs the desktop app.");
    return;
  }
  if (googleSignedIn) {
    if (!window.confirm("Sign out of Google in WebBrew?")) return;
    googleSignedIn = (await DESKTOP.googleSignOut()).signedIn;
    renderGoogleStatus();
    showToast(googleSignedIn ? "Couldn’t sign out of Google. Try again." : "Signed out of Google.");
    return;
  }
  showToast("Sign in to Google in the window that just opened.");
  googleSignedIn = (await DESKTOP.googleSignIn()).signedIn;
  renderGoogleStatus();
  showToast(googleSignedIn ? "You’re signed in to Google in WebBrew." : "Google sign-in was closed before it finished.");
}

document.getElementById("google-login").addEventListener("click", handleGoogleButton);
if (DESKTOP) {
  DESKTOP.googleStatus().then((status) => {
    googleSignedIn = status.signedIn;
    renderGoogleStatus();
  }).catch(() => {});
}
document.querySelectorAll("[data-theme-choice]").forEach((button) => {
  button.addEventListener("click", () => setTheme(button.dataset.themeChoice));
});
document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});
document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.go));
});
document.getElementById("menu-button").addEventListener("click", () => {
  elements.menuPopover.hidden = !elements.menuPopover.hidden;
});
document.addEventListener("click", (event) => {
  if (!elements.menuPopover.hidden && !elements.menuPopover.contains(event.target) && !document.getElementById("menu-button").contains(event.target)) {
    elements.menuPopover.hidden = true;
  }
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "l") {
    event.preventDefault();
    elements.address.focus();
    elements.address.select();
  } else if (!DESKTOP && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "o") {
    event.preventDefault();
    promptOpenHtml();
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "t") {
    event.preventDefault();
    createTab();
  } else if (event.key === "Escape") elements.menuPopover.hidden = true;
});

readSavedState();
if (!state.tabs.length) createTab();
renderHome();
render();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.warn("WebBrew could not enable offline support.", error);
  });
}
