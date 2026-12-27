(function () {
    if (window.lyrionWeb) return;
    window.lyrionWeb = true;

    const app = !!window.LyrionHost;
    const embedded = window.top !== window && window.name === "lg-settings" && location.pathname.startsWith("/settings/");

    const theme = document.documentElement.dataset.lgTheme || "black";
    const accent = "#c6fd9c";
    const paint = text => theme !== "white" ? text : text.replace(/(#|%23)([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (match, mark, hex) => {
        const full = (hex.length === 3 ? hex.replace(/./g, "$&$&") : hex).toLowerCase();
        if (full === "c6fd9c") return mark + "3f7d1f";
        if (full === "142010") return mark + "e5f4da";
        const value = parseInt(full.slice(0, 2), 16);
        if (full !== full.slice(0, 2).repeat(3)) return match;
        const flipped = value >= 85 && value <= 160 ? Math.round((255 - value) * 0.8) : 255 - value;
        return mark + flipped.toString(16).padStart(2, "0").repeat(3);
    });
    const paths = {
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        back: '<path d="M15 5l-7 7 7 7"/>',
        chevron: '<path d="M9 5l7 7-7 7"/>',
        library: '<path d="M5 4v16M10 4v16M14.5 5l5 14.5"/>',
        playing: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>',
        settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
        server: '<rect x="4" y="4.5" width="16" height="6" rx="2"/><rect x="4" y="13.5" width="16" height="6" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
        help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.5a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.6M12 16.500h.01"/>',
        search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.500L20 20"/>',
        play: '<path d="M8 5.500v13l10.500-6.500z"/>',
        pause: '<path d="M8.500 5.500v13M15.500 5.500v13"/>',
        prev: '<path d="M18 6v12l-9-6zM6 6v12"/>',
        next: '<path d="M6 6v12l9-6zM18 6v12"/>',
        repeat: '<path d="M17 3.500l3 3-3 3M20 6.500H8a4 4 0 0 0-4 4M7 20.500l-3-3 3-3M4 17.500h12a4 4 0 0 0 4-4"/>',
        repeatOne: '<path d="M17 3.500l3 3-3 3M20 6.500H8a4 4 0 0 0-4 4M7 20.500l-3-3 3-3M4 17.500h12a4 4 0 0 0 4-4M11 10.500l1.500-1v5"/>',
        shuffle: '<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c5 0 5-10 10-10h3M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>',
        minus: '<path d="M6 12h12"/>',
        plus: '<path d="M12 6v12M6 12h12"/>',
        power: '<path d="M12 3.500V12M7 6.500a8 8 0 1 0 10 0"/>',
        heart: '<path d="M12 19.500C5 15 3.500 11.500 3.500 9a4.300 4.300 0 0 1 8.500-1.500A4.300 4.300 0 0 1 20.500 9c0 2.500-1.500 6-8.500 10.500z"/>',
        more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
        trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
        music: '<path d="M9 17.500V5.500l10-2v12"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
        radio: '<circle cx="12" cy="12" r="2"/><path d="M8 16a5.600 5.600 0 0 1 0-8M16 8a5.600 5.600 0 0 1 0 8M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14"/>',
        apps: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>',
        extras: '<path d="M12 3.500l2.500 5.500 6 .700-4.500 4 1.200 6-5.200-3-5.200 3 1.200-6-4.500-4 6-.700z"/>',
        artist: '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>',
        tag: '<path d="M4 4h7.500l8.500 8.500-7.500 7.500L4 11.500zM8 8h.01"/>',
        clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
        folder: '<path d="M3.500 7a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
        list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>',
        info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8h.01"/>',
        speaker: '<rect x="6" y="3.500" width="12" height="17" rx="2.500"/><circle cx="12" cy="14" r="3.500"/><path d="M12 7.500h.01"/>'
    };

    const svg = (name, color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${color || "#ddd"}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
    const url = (name, color) => `url("data:image/svg+xml,${encodeURIComponent(svg(name, color))}")`;

    const logo = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="209 327 840 627" width="30" height="22" fill="' + accent + '">' + [[209,586,104],[297,474,324],[389,367,541],[478,536,204],[568,475,325],[656,327,626],[747,423,435],[836,533,210],[926,409,464],[1015,586,106]].map(b => `<rect x="${b[0]}" y="${b[1]}" width="34" height="${b[2]}" rx="17"/>`).join("") + "</svg>")}")`;

    const images = {
        "b_play": "play", "b_add": "plus", "b_favorite": "heart", "b_mmix": "more", "b_mmmix": "more", "b_delete": "trash", "b_remove": "trash", "b_inspect": "info", "b_search": "search",
        "artists_": "artist", "composers_": "artist", "albums_": "playing", "genres_": "tag", "years_": "clock", "newmusic": "clock", "playlists": "list", "musicfolder": "folder", "search": "search", "randomplay": "shuffle", "musicmagic": "music", "radiopresets": "heart", "radiolocal": "radio", "radiomusic": "music", "radiosports": "radio", "radionews": "radio", "radiotalk": "radio", "radioworld": "radio", "radiosearch": "search", "podcasts": "radio", "radio_": "radio", "favorites": "heart", "/RandomPlay/": "shuffle", "/DontStopTheMusic/": "repeat", "/RemoteLibrary/": "library", "/Sounds/": "music", "plugin_": "apps", "alarm_": "clock", "tuneinurl": "radio", "b_edit": "settings"
    };

    let icons = Object.entries(images)
        .map(([file, name]) => `img[src*="${file}"]:not([src*="/music/"]) { content: ${url(name, file.startsWith("b_") ? "#aaa" : accent)}; }`)
        .join("\n");

    icons = `img:where([src$="_25x25.png"]) { content: ${url("music", accent)}; }\n` + icons;

    const menu = { MY_MUSIC: "music", RADIO: "radio", PLUGIN_MY_APPS_MODULE_NAME: "apps", FAVORITES: "heart", PLUGINS: "extras" };
    icons += Object.entries(menu)
        .map(([id, name]) => `.homeMenuItem#${id} > img.disclosure_home { content: ${url(name, accent)}; }`)
        .join("\n");

    const buttons = {
        "#ctrlPrevious": "prev", "#ctrlTogglePlay .btn-play": "play", "#ctrlTogglePlay .btn-pause": "pause", "#ctrlNext": "next",
        "#ctrlRepeat": "repeat", "#ctrlRepeat .btn-repeat-1": "repeatOne", "#ctrlShuffle": "shuffle"
    };
    icons += Object.entries(buttons)
        .map(([selector, name]) => `${selector} button { background-image: ${url(name)} !important; }`)
        .join("\n");
    icons += `
        #ctrlRepeat .btn-repeat-1 button { background-image: ${url("repeatOne", accent)} !important; }
        #ctrlRepeat .btn-repeat-2 button { background-image: ${url("repeat", accent)} !important; }
        #ctrlShuffle .btn-shuffle-1 button, #ctrlShuffle .btn-shuffle-2 button { background-image: ${url("shuffle", accent)} !important; }
        #ctrlTogglePlay .btn-play button { background-image: ${url("play", "#000")} !important; }
        #ctrlTogglePlay .btn-pause button { background-image: ${url("pause", "#000")} !important; }
    `;

    const css = `
        * { font-family: "JetBrains Mono", "Roboto Mono", monospace !important; -webkit-tap-highlight-color: transparent; }
        html, body, #background, .x-panel-body, .x-panel-bwrap, .x-panel, .x-tab-panel-body, .x-window-body, .x-plain-body, .inner_content, #content, .scrollingPanel { background: #000 !important; color: #e4e4e4 !important; border-color: #1a1a1a !important; }
        a, a:visited, td, th, label, legend, h1, h2, h3, h4, .prefHead, .prefDesc, .settingGroup, .settingSection, .homeMenuItem, .browsedbListItem, .playlistSongDetail, .songInfoText { color: #e4e4e4 !important; text-decoration: none !important; }
        ::-webkit-scrollbar { width: 0; height: 0; }
        #footer, .x-layout-split, .inner_top, .inner_bottom, #leftheader, #leftfooter, #rightheader, #rightfooter, #ctrlBar #ctrlVolumeDown, #ctrlBar #ctrlVolume, #ctrlBar #ctrlVolumeUp, #ctrlBar #ctrlPower, #ctrlUndock, #ctrlCollapse, #ctrlExpand, #ctrlBitrate, #ctrlBar img[src*="spacer"]:not(.x-tree-ec-icon):not([id]) { display: none !important; }

        .lg-header, .lg-header .x-panel-bwrap, .lg-header .x-panel-body { position: fixed !important; left: 0 !important; top: 0 !important; width: 100% !important; height: 56px !important; z-index: 20; }
        #header { display: flex !important; align-items: center; justify-content: space-between; height: 56px !important; padding: 0 60px 0 16px !important; box-sizing: border-box; border-bottom: 1px solid #141414; background: #000 !important; }
        #header > span { position: static !important; float: none !important; margin: 0 !important; }
        #header a { display: flex; align-items: center; gap: 10px; }
        #squeezeboxLogo { content: ${logo}; position: static !important; flex: none; width: 30px !important; height: 22px !important; background: none !important; margin: 0 !important; }
        #playerChooser, #playerChooser table { display: flex; position: static !important; margin: 0 !important; padding: 0 !important; top: auto !important; }
        #playerChooser tbody { display: block; } #playerChooser tr { display: flex; align-items: center; } #playerChooser .x-btn-ml, #playerChooser .x-btn-mr { display: none; }
        #playerChooser, #playerChooser table, #playerChooser td, #playerChooser em, #playerChooser button { height: 38px !important; }
        #playerChooser td, #playerChooser em, #playerChooser button { display: block; }
        .lg-settings #header a { display: none; }
        .lg-settings #header::before { content: var(--title); font-size: 16px; color: #e4e4e4; }
        #header a[href*="lyrion.org"]::after { content: "lyrion go"; font-size: 16px; color: #e4e4e4; }
        #playerChooser table, #playerChooser td { background: none !important; }
        #playerChooser button { padding: 0 14px !important; border: 1px solid #222 !important; border-radius: 12px; background: #0d0d0d !important; color: #e4e4e4 !important; font-size: 12px; }
        #playerChooser .x-btn-split { background: none !important; padding: 0 !important; }
        #playerChooser button { padding-left: 38px !important; background: #0d0d0d ${url("speaker", accent)} 12px center / 18px no-repeat !important; }
        #lg-help, #lg-back { position: fixed; top: 9px; right: 12px; width: 38px; height: 38px; z-index: 30; border: 1px solid #222; border-radius: 12px; background: #0d0d0d; padding: 8px; }
        #lg-help svg, #lg-back svg { display: block; width: 20px; height: 20px; }

        .lg-view { position: fixed !important; left: 0 !important; right: 0 !important; top: 56px !important; bottom: 64px !important; width: auto !important; height: auto !important; }
        html:not([data-view="playing"]) .lg-right, html[data-view="playing"] .lg-left { visibility: hidden; pointer-events: none; }
        .lg-view .x-panel, .lg-view .x-panel-bwrap, .lg-view .x-panel-body { box-sizing: border-box; position: static !important; width: 100% !important; height: 100% !important; }
        .lg-view .x-panel:has(#leftheader), .lg-view .x-panel:has(#leftfooter), .lg-view .x-panel:has(#rightheader), .lg-view .x-panel:has(#rightfooter) { display: none !important; }
        .x-border-panel:has(#footer):not(:has(#leftcontent, #rightcontent)) { display: none !important; }
        #leftcontent { width: 100% !important; height: 100% !important; }
        #rightcontent { height: 100% !important; overflow: auto; }

        #lg-nav { position: fixed; left: 0; right: 0; bottom: 0; height: 64px; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; background: #000; border-top: 1px solid #141414; z-index: 40001; }
        #lg-nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; border: 0; background: none; color: #6f6f6f; font-size: 11px; }
        html.lg-web #lg-nav { grid-auto-columns: 120px; justify-content: center; column-gap: 24px; }
        #lg-nav button span { display: flex; padding: 3px 16px; border-radius: 14px; }
        #lg-nav button svg { width: 22px; height: 22px; stroke: currentColor; }
        #lg-nav button.lg-on { color: ${accent}; }
        #lg-nav button.lg-on span { background: #142010; }

        #playerControlPanel, #playerbox { height: auto !important; background: #000 !important; border: 0 !important; }
        #playerbox > div { display: flex; flex-direction: column; margin: 12px 12px 10px; padding: 0 14px; border: 1px solid #1c1c1c; border-radius: 18px; }
        #expandedPlayerPanel { order: 1; display: flex !important; flex-direction: column; align-items: center; height: auto !important; text-align: center; }
        #ctrlCurrentArt { float: none !important; position: static !important; width: min(52vw, 28vh, 280px) !important; height: min(52vw, 28vh, 280px) !important; margin: 14px auto 12px !important; }
        #ctrlCurrentArt img { width: 100% !important; height: 100% !important; object-fit: cover; border-radius: 14px; border: 1px solid #1c1c1c; }
        #ctrlCurrentSongInfo { position: static !important; float: none !important; margin: 0 !important; width: 100%; height: auto !important; }
        #ctrlCurrentTitle { font-size: 15px; margin-bottom: 6px; white-space: normal !important; }
        #ctrlCurrentArtist, #ctrlCurrentAlbum { font-size: 13px; margin: 3px 0; }
        #ctrlCurrentArtist a, #ctrlCurrentAlbum a { color: #888 !important; }
        #ctrlPlaytimePanel { position: relative !important; display: flex; flex-wrap: wrap; justify-content: space-between; margin: 10px 0 20px; padding: 0; width: 100%; height: auto !important; }
        #ctrlPlaytimePanel > div:has(#ctrlProgress) { order: -1; width: 100%; }
        #ctrlPlaytime, #ctrlPlaytimeRight { position: static !important; float: none !important; font-size: 11px; color: #777; }
        #ctrlPlaytimeRight { font-size: 0 !important; }
        #ctrlRemainingTime { font-size: 11px; }
        #ctrlPlayNum, #ctrlSongCount { display: none; }
        #ctrlProgress { display: flex; align-items: center; width: 100% !important; height: 24px !important; position: static !important; float: none !important; background: none !important; margin: 0 !important; }
        #ctrlProgress img { display: block; padding: 0; border: 0; background: none !important; content: url("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"); }
        #ctrlProgress .progressLeft, #ctrlProgress .progressRight { width: 0 !important; }
        #ctrlProgress .progressFillLeft { height: 4px !important; border-radius: 2px; background: ${accent} !important; }
        #ctrlProgress .progressFillRight { height: 4px !important; border-radius: 2px; background: #222 !important; }
        #ctrlProgress .progressIndicator { width: 12px !important; height: 12px !important; border-radius: 6px; background: ${accent} !important; }

        html.lg-idle #ctrlCurrentTitle::before { content: "Nothing to play"; color: #777; }
        html.lg-idle #ctrlTrackInfo, html.lg-idle #playList { display: none !important; }

        #ctrlBar { order: 2; display: flex !important; justify-content: center; align-items: center; gap: 8px; width: 100%; margin-bottom: 22px; }
        #ctrlBar tbody, #ctrlBar tr, #ctrlBar td:not([id]), #ctrlBar table:not([class*="btn"]) { display: contents !important; }
        #ctrlBar td[id], #ctrlBar td[id] > table { display: flex !important; align-items: center; justify-content: center; background: none !important; padding: 0 !important; }
        #ctrlBar [class*="btn"] td { background: none !important; padding: 0; }
        #ctrlBar button { width: 48px !important; height: 48px !important; border: 1px solid #222 !important; border-radius: 12px; background-color: #0d0d0d !important; background-repeat: no-repeat !important; background-position: center !important; background-size: 21px !important; }
        #ctrlRepeat { order: 1; } #ctrlPrevious { order: 2; } #ctrlTogglePlay { order: 3; } #ctrlNext { order: 4; } #ctrlShuffle { order: 5; }
        #ctrlTogglePlay button { width: 64px !important; background-color: ${accent} !important; border-color: ${accent} !important; background-size: 24px !important; }

        .lg-right > .x-panel-bwrap > .x-panel-body { display: flex !important; flex-direction: column; }
        .lg-right .x-panel:has(#rightcontent) { flex: 1; min-height: 0; }
        .lg-right .x-panel:has(#rightcontent) > .x-panel-bwrap { display: flex; flex-direction: column; }
        .lg-right .x-panel:has(#rightcontent) .x-panel-body { flex: 1; min-height: 0; height: auto !important; }
        .lg-right .x-panel-bbar { flex: none; height: 52px !important; border-top: 1px solid #141414; }
        .lg-right .x-panel-bbar .x-toolbar { padding: 0 !important; border: 0 !important; background: #000 !important; }
        #playlistCommandSpacer { width: 100%; height: 52px; padding: 0 8px; }
        #playlistCommandSpacer table.x-btn td, #playlistCommandSpacer em { background: none !important; padding: 0 !important; }
        #playlistTab, .playlistTab { height: auto !important; padding: 0 !important; }
        #playlistCommands { margin: 0 !important; }
        .lg-right #playlistTab { position: sticky; bottom: 0; z-index: 5; padding: 4px 0 8px !important; background: #000 !important; }
        #playlistCommandSpacer, #playlistCommandSpacer > tbody { display: block; box-sizing: border-box; }
        #playlistCommandSpacer > tbody > tr { display: flex; align-items: center; gap: 8px; height: 52px; }
        #playlistCommandSpacer > tbody > tr > td { display: block; padding: 0; }
        #playlistCommandSpacer > tbody > tr > td:nth-child(2) { flex: 1; }
        #playlistCommandSpacer span[id^=btn], #playlistCommandSpacer span[id^=btn] table, #playlistCommandSpacer span[id^=btn] em { display: block; width: 40px !important; height: 40px !important; margin: 0 !important; }
        #playlistCommandSpacer #current_playlist_summary { position: static !important; margin: 0 !important; padding: 0 !important; line-height: 20px; }
        #playlistCommandSpacer #current_playlist_summary br { display: none; }
        #btnPlaylistToggleArtwork, #btnPlaylistSave, #btnPlaylistClear { position: static !important; display: block; }
        #current_playlist_summary { text-align: center; font-size: 11px; color: #666; }
        #playlistCommandSpacer button { width: 40px !important; height: 40px !important; padding: 0 !important; border: 1px solid #1c1c1c; border-radius: 12px; font-size: 0; background: center / 20px no-repeat transparent !important; }
        #btnPlaylistToggleArtwork button { background-image: ${url("list")} !important; }
        #btnPlaylistSave button { background-image: ${url("heart")} !important; }
        #btnPlaylistClear button { background-image: ${url("trash")} !important; }
        #playlistPanel, #playList { height: auto !important; overflow: visible !important; background: #000 !important; }
        #playList { padding: 0 12px 12px; }
        .draggableSong { border: 1px solid #1c1c1c; border-top: 0; background: none !important; }
        .draggableSong:not(.draggableSong + .draggableSong) { border-top: 1px solid #1c1c1c; border-radius: 18px 18px 0 0; }
        .draggableSong:not(:has(+ .draggableSong)) { border-radius: 0 0 18px 18px; }
        .draggableSong:not(.draggableSong + .draggableSong):not(:has(+ .draggableSong)) { border-radius: 18px; }
        .draggableSong.currentSong { box-shadow: inset 2px 0 ${accent}; }
        .draggableSong .browsedbListItem { display: grid; grid-template-columns: auto 1fr auto; column-gap: 12px; align-items: center; padding: 8px 10px !important; height: auto !important; }
        .playlistCover { grid-row: 1 / span 3; position: static !important; float: none !important; margin: 0 !important; }
        .playlistCover img { width: 46px !important; height: 46px !important; border-radius: 10px; }
        .playlistSongDetail { grid-column: 2; position: static !important; margin: 0 !important; padding: 0 !important; font-size: 13px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .playlistSongDetail ~ .playlistSongDetail, .playlistSongDetail ~ .playlistSongDetail a { font-size: 11px; color: #777 !important; }
        .playlistControls { grid-column: 3; grid-row: 1 / span 3; position: static !important; display: flex !important; align-items: center; gap: 6px; background: none !important; }
        .playlistControls img, .browsedbControls img, #songInfoPlayLinks img { width: 20px !important; height: 20px !important; padding: 6px; border-radius: 10px; }
        .playlistControls img[src*="spacer"], .playlistControls img[src*="b_play"] { display: none; }
        #playList ~ *, #playlistPanel .infoTab, #playlistPanel #infoTab { background: #000 !important; }

        #inner_header { display: flex; align-items: center; min-height: 52px; height: auto !important; padding: 0 12px !important; background: #000 !important; border: 0 !important; }
        #inner_header .pagetitle { display: flex; flex: 1; justify-content: space-between; align-items: center; position: static !important; font-size: 15px; padding-left: 4px; }
        #inner_header, #inner_header .pagetitle, #inner_header .pagetitle * { color: #e4e4e4 !important; }
        #headerSearch { position: static !important; display: flex; }
        #headerSearchBtn { width: 38px !important; height: 38px !important; border: 1px solid #222 !important; border-radius: 12px; background: ${url("search")} center / 20px no-repeat !important; }
        .crumblist { margin: 0 12px 10px; padding: 10px 14px; font-size: 11px; color: #444 !important; white-space: nowrap; overflow-x: auto; border: 1px solid #1c1c1c !important; border-radius: 12px; background: #000 !important; }
        .crumblist a { color: #777 !important; }
        .crumblist a:last-of-type { color: ${accent} !important; }
        #mainbody { height: auto !important; overflow: visible !important; padding: 0 !important; }
        #browsedbList, #browsedblist { height: auto !important; overflow: visible !important; padding: 0 12px 12px !important; }
        #homeMenu { margin: 0 12px 12px; padding: 0 14px !important; height: auto !important; overflow: visible !important; border: 1px solid #1c1c1c; border-radius: 18px; }
        .selectorMarker, .selectorMarker.mouseOver, .mouseOver { background: none !important; }
        .homeMenuItem { display: flex; align-items: center; gap: 12px; height: auto !important; min-height: 54px !important; margin: 0; padding: 0 !important; border: 0; border-top: 1px solid #131313; font-size: 13px; }
        #homeMenu > .selectorMarker:first-child > .homeMenuItem { border-top: 0; }
        .homeMenuItem:active, .browsedbListItem:active { background: #0d0d0d !important; }
        .homeMenuItem > img.disclosure_home { width: 20px !important; height: 20px !important; margin: 0 !important; background: none !important; }
        #homeMenu > .selectorMarker > .homeMenuItem::after, .expandableHomeMenuItem > .selectorMarker > .homeMenuItem::after { content: ${url("chevron", "#555")}; margin-left: auto; height: 20px; width: 20px; }
        .expandableHomeMenuItem { margin-left: 32px; }
        .homeMenuItem .browsedbControls, #advSearchMenuItem { display: none !important; }
        .homeMenuItem#SEARCH .browseItemLink { flex: none; }
        .homeMenuItem:not(#SEARCH) > a, .homeMenuItem:not(#SEARCH) .browseItemLink { flex: 1 1 auto; width: auto !important; min-width: 70%; }
        .homeMenuItem .browseItemLink { display: flex; flex: 1; align-items: center; gap: 14px; }
        .browseCover { display: flex; position: static !important; float: none !important; margin: 0 !important; }
        .browseCover img { width: 20px !important; height: 20px !important; }
        .browseCover img[src*="/music/"], .browseCover img[src*="imageproxy"] { width: 44px !important; height: 44px !important; border-radius: 10px; }
        .smallBrowseItemDetail { margin: 0 !important; padding: 0 !important; line-height: normal !important; }
        .browsedbListItem { min-height: 52px; height: auto !important; box-sizing: border-box; }
        #content .browsedbListItem { display: flex; align-items: center; gap: 10px; margin: 0; padding: 8px 8px 8px 14px !important; border: 1px solid #1c1c1c; border-top: 1px solid #131313; border-bottom: 0; font-size: 13px; }
        #content .selectorMarker:not(.selectorMarker + .selectorMarker) > .browsedbListItem { border-top-color: #1c1c1c; border-radius: 18px 18px 0 0; }
        #content .selectorMarker:not(:has(+ .selectorMarker)) > .browsedbListItem { border-bottom: 1px solid #1c1c1c; border-radius: 0 0 18px 18px; }
        #content .selectorMarker:not(.selectorMarker + .selectorMarker):not(:has(+ .selectorMarker)) > .browsedbListItem { border-radius: 18px; }
        #content .browsedbListItem > div { flex: 1; min-width: 0; line-height: 1.5; }
        #content .browsedbControls { position: static !important; display: flex !important; flex: none; }
        #songInfo { display: flex; flex-direction: column; align-items: center; padding: 8px 14px 14px; }
        #COVERART, #COVERART .songInfoText { position: static !important; float: none !important; margin: 0 !important; }
        #COVERART img { width: 180px !important; height: 180px !important; border-radius: 18px; }
        #linkedSongInfoItems { box-sizing: border-box; margin: 14px 0 0 !important; width: 100%; font-size: 12px; border: 1px solid #1c1c1c; border-radius: 18px; }
        #songInfoPlayLinks { display: flex; justify-content: center; gap: 10px; width: 100%; margin: 0 0 14px !important; padding: 0 !important; float: none !important; position: static !important; }
        #linkedSongInfoItems { padding: 12px 14px !important; text-align: left; line-height: 2; }
        #linkedSongInfoItems .songInfoTitle, #linkedSongInfoItems .songInfoText { display: inline !important; float: none !important; position: static !important; width: auto !important; padding: 0 !important; margin: 0 !important; }
        #songInfoPlayLinks img { border: 1px solid #222; border-radius: 14px; padding: 10px; }
        .searchHeader { padding: 4px 10px 10px; }
        .searchHeader table, .searchHeader tbody { display: block; width: 100%; }
        .searchHeader tr { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .searchHeader td { display: block; padding: 0 !important; }
        .searchHeader td:first-child { flex: 1; }
        #livesearch { width: 100% !important; max-width: none; box-sizing: border-box; height: 40px !important; }
        #advSearchLink { width: 100%; font-size: 12px; text-align: right; }
        #advSearchLink a { color: #888 !important; }
        .searchResultHeader { padding: 12px 16px 8px !important; font-size: 12px; font-weight: normal; color: #777 !important; background: none !important; border: 0 !important; }
        #browsedblist { padding: 0 10px; }
        #browsedblist .searchResultHeader { padding-left: 6px !important; }
        table.x-btn td, table.x-btn em { background: none !important; }
        :is(#searchButton, #playerSelector, #settingsSelector) button { height: 40px !important; padding: 0 16px !important; border: 1px solid #222 !important; border-radius: 12px; background: #0d0d0d !important; color: #eee !important; font-size: 12px; }
        #toolbar.buttonbar { box-sizing: border-box; position: static !important; flex: none; width: 100% !important; padding: 8px 17px !important; }
        #toolbar.buttonbar table#ext-none, #toolbar.buttonbar > table { width: 100%; }
        #toolbar.buttonbar > table td:last-child { text-align: right; }
        #toolbar.buttonbar table.x-btn { display: inline-table; }
        body:has(> #settingsForm), body:has(#toolbar) { display: flex; flex-direction: column; height: 100vh; margin: 0; overflow: hidden; }
        body:has(#toolbar) > #content { flex: 1; min-height: 0; height: auto !important; overflow: auto; }
        .playericon, #questionmark { display: none !important; }
        .lg-settings #squeezeboxLogo, .lg-settings #inner_header:has(.pagetitle) { display: none !important; }
        .helpsection, #helpsection { float: none !important; position: static !important; margin: 0 !important; width: auto !important; }
        #helpsection > br { display: none; }
        .prefs table:has(input[name^=pref_mediadirs]), .prefs table:has(input[name^=pref_mediadirs]) > tbody { display: block; width: 100%; }
        .prefs table:has(input[name^=pref_mediadirs]) tr:has(th) { display: none; }
        .prefs table:has(input[name^=pref_mediadirs]) tr { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .prefs table:has(input[name^=pref_mediadirs]) tr + tr:has(input) { border-top: 1px solid #131313; margin-top: 12px; padding-top: 12px; }
        .prefs table:has(input[name^=pref_mediadirs]) td { display: block; padding: 0; }
        .prefs table:has(input[name^=pref_mediadirs]) td:first-child { display: flex; flex: 1 1 100%; gap: 8px; align-items: center; font-size: 0; }
        .prefs table:has(input[name^=pref_mediadirs]) td:first-child br { display: none; }
        .prefs table:has(input[name^=pref_mediadirs]) td:first-child input[type=text] { flex: 1; min-width: 0; width: auto !important; }
        .prefs table:has(input[name^=pref_mediadirs]) td:nth-child(2) { display: flex; flex: 1; align-items: center; justify-content: space-between; min-height: 36px; }
        .prefs table:has(input[name^=pref_mediadirs]) td:nth-child(2)::before { content: "scan for music"; color: #6f6f6f; font-size: 11px; }
        .prefs table:has(input[name^=pref_mediadirs]) tr:not(:has(input[type=submit])) td:nth-child(2) { display: none; }
        .prefs table:not(:has(input[type=text])):has(input[type=checkbox]), .prefs table:not(:has(input[type=text])):has(input[type=checkbox]) > tbody, .prefs table:not(:has(input[type=text])):has(input[type=checkbox]) tr { display: block; width: 100%; }
        .prefs table:not(:has(input[type=text])):has(input[type=checkbox]) td { display: none; padding: 0; }
        .prefs table:not(:has(input[type=text])):has(input[type=checkbox]) td:has(input) { display: flex; }
        .prefs td:has(> input[type=checkbox] + label) { display: flex; align-items: center; min-height: 46px; border-bottom: 1px solid #131313; }
        .prefs tr:last-child td:has(> input[type=checkbox] + label):last-of-type { border-bottom: 0; }
        .prefs td > input[type=checkbox] + label { order: -1; flex: 1; margin: 0 8px 0 0; line-height: 1.4; }
        #COVERART img, #COVERART a, #COVERART span { border: 0 !important; }
        .x-menu-sep { height: 1px !important; border: 0 !important; background: #222 !important; }
        .lg-help-page img[src*="help"], .lg-help-page img[src*="quickstart"] { display: none !important; }
        .infoTab, #infoTab { background: #000 !important; color: #555 !important; border: 0 !important; font-size: 11px; }

        input[type=text], input[type=password], input[type=number], select, textarea, .stdedit { background: #0d0d0d !important; color: #eee !important; border: 1px solid #222 !important; border-radius: 12px !important; padding: 9px 12px !important; height: auto !important; max-width: calc(100vw - 80px); outline: none; }
        input[type=text]:focus, input[type=password]:focus, select:focus, textarea:focus { border-color: ${accent} !important; }
        input[type=checkbox] { appearance: none; -webkit-appearance: none; position: relative; width: 40px; height: 24px; box-sizing: border-box; border: 0 !important; border-radius: 12px !important; padding: 0 !important; height: 24px !important; flex: none; background: #1f1f1f !important; vertical-align: middle; }
        input[type=checkbox]::after { content: ""; position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 8px; background: #777; transition: transform .15s; }
        input[type=checkbox]:checked { background: ${accent} !important; }
        input[type=checkbox]:checked::after { background: #000; transform: translateX(16px); }
        input[type=radio] { appearance: none; -webkit-appearance: none; box-sizing: border-box; width: 18px; height: 18px; margin: 0 8px 0 0; border: 2px solid #444; border-radius: 9px; vertical-align: middle; }
        input[type=radio]:checked { border: 5px solid ${accent}; }
        input[type=radio] + label { display: inline-block; width: calc(100% - 56px); vertical-align: top; line-height: 1.4 !important; margin-bottom: 10px; }
        input[type=checkbox] + label { margin-left: 8px; }
        input[type=submit], input[type=button], input.stdclick, button.stdclick { background-color: #0d0d0d; color: #eee !important; border: 1px solid #222 !important; border-radius: 12px !important; padding: 8px 14px !important; height: auto !important; margin: 3px 0; }
        .buttonbar table.x-btn td, .buttonbar table.x-btn em, #playerChooser em { background: none !important; }
        .buttonbar { display: flex; justify-content: flex-end; padding: 2px 10px !important; height: auto !important; }
        .buttonbar table { width: auto; }
        .buttonbar table.x-btn td { padding: 0 !important; }
        .buttonbar button { height: 34px !important; min-width: 84px; border: 1px solid #222 !important; border-radius: 12px; background: #0d0d0d !important; color: #eee !important; }
        .x-menu { background: #0a0a0a !important; border: 1px solid #222 !important; border-radius: 16px; padding: 6px !important; }
        .x-menu-list-item { background: none !important; }
        .x-menu-item { color: #e4e4e4 !important; padding-top: 8px !important; padding-bottom: 8px !important; border: 0 !important; border-radius: 10px; }
        .x-window, .x-window-tl, .x-window-tr, .x-window-tc, .x-window-ml, .x-window-mr, .x-window-mc, .x-window-bl, .x-window-br, .x-window-bc { background: #0a0a0a !important; color: #e4e4e4 !important; }
        .x-shadow { display: none !important; }
        .x-window-dlg { box-sizing: content-box; border: 1px solid #222; border-radius: 18px; background: #0a0a0a !important; overflow: hidden; }
        .x-window-dlg * { background-image: none !important; border-color: transparent !important; }
        .x-window-dlg .x-window-header-text { color: #e4e4e4 !important; font-size: 14px; font-weight: normal; }
        .x-window-dlg .x-window-header { padding: 8px 6px !important; }
        .x-window-dlg .ext-mb-content, .x-window-dlg .ext-mb-content * { color: #bbb !important; font-size: 12px; line-height: 1.6; }
        .x-window-dlg .ext-mb-icon { display: none; }
        .x-window-dlg table.x-btn td, .x-window-dlg table.x-btn em { background: none !important; padding: 0 !important; }
        .x-window-dlg table.x-btn button { height: 36px !important; min-width: 72px; padding: 0 12px !important; border: 1px solid #222 !important; border-radius: 12px; background: #0d0d0d !important; color: #eee !important; font-size: 12px; }
        .x-window-dlg table.x-btn button:active { background: #1a1a1a !important; }
        .ext-el-mask { background: #000 !important; opacity: .7 !important; }
        #lg-settings { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; background: #000; z-index: 35000; visibility: hidden; }
        #lg-settings.lg-open { visibility: visible; }
        html.lg-from-right #lg-settings.lg-open { animation: lg-right .2s ease-out; }
        html.lg-from-left #lg-settings.lg-open { animation: lg-left .2s ease-out; }

        .lg-settings #header { padding-left: 62px !important; }
        #lg-back { left: 12px; right: auto; }
        .lg-settings #inner_header { display: block; padding: 0 12px !important; }
        #settingsTabs, #settingsTabs .x-tab-panel, .x-tab-panel-header, .x-tab-strip-wrap { width: 100% !important; margin: 0 !important; padding: 0 !important; }
        .x-tab-panel-header, .x-tab-strip-wrap, .x-tab-strip-spacer, .x-tab-strip, .x-tab-right, .x-tab-left, .x-tab-strip-inner { background: none !important; border: 0 !important; height: auto !important; }
        .x-tab-strip-wrap { overflow-x: auto !important; }
        .x-tab-strip { width: max-content !important; }
        .x-tab-scroller-left, .x-tab-scroller-right, .x-tab-strip-spacer { display: none !important; }
        .x-tab-strip li { margin: 0 6px 0 0 !important; padding: 0 !important; }
        .x-tab-right, .x-tab-left, .x-tab-strip-inner { padding: 0 !important; }
        .x-tab-strip-text { display: block; padding: 7px 12px !important; border: 1px solid #222; border-radius: 12px; background: #0d0d0d; color: #777 !important; font-size: 11px !important; font-weight: normal !important; white-space: nowrap; }
        .x-tab-strip-active .x-tab-strip-text { background: ${accent}; border-color: ${accent}; color: #000 !important; }
        .settingSection { margin: 0 !important; padding: 0 12px !important; border: 0 !important; background: none !important; }
        .settingGroup { position: relative !important; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; }
        .settingGroup .prefHead, .prefHead { position: static !important; width: auto !important; margin: 18px 6px 8px !important; padding: 0 28px 0 0 !important; background: none !important; border: 0 !important; color: #666 !important; font-size: 11px !important; font-weight: normal !important; text-transform: lowercase; }
        .prefs { margin: 0 !important; padding: 14px !important; overflow-x: auto; border: 1px solid #1c1c1c; border-radius: 18px; font-size: 12px; line-height: 1.6; }
        .prefs input[type=text], .prefs input[type=password], .prefs select { box-sizing: border-box; width: 100%; max-width: 100%; font-size: 12px; }
        .prefs input[type=submit], .prefs input[type=button] { font-size: 12px; }
        .prefs label { line-height: 2; }
        .prefs h1 { font-size: 13px !important; }
        .prefs div.stdedit, .prefs li, .prefs p, .prefs span { font-size: 12px !important; }
        .prefs div.stdedit { background: none !important; border: 0 !important; padding: 0 !important; }
        .prefs table:not(:has(input[name^=pref_mediadirs])):has(td + td input[type=text]) { width: 100%; table-layout: fixed; }
        .prefs table:not(:has(input[name^=pref_mediadirs])) th { font-weight: normal; font-size: 11px; color: #666 !important; text-align: left; vertical-align: bottom; }
        .prefs table:not(:has(input[name^=pref_mediadirs])) td input[type=text] { width: 100% !important; }
        .prefDesc { padding: 0 6px 8px; color: #777 !important; font-size: 11px; line-height: 1.6; }
        .prefHelp { content: ${url("info", "#555")}; position: absolute !important; left: auto !important; right: 6px; top: 0 !important; width: 16px !important; height: 16px !important; }
        .selectorMarker { padding: 0 !important; margin: 0 !important; }
        .lg-settings #header { height: 40px !important; border: 0; }
        .lg-settings #lg-back { top: 3px; width: 34px; height: 34px; padding: 6px; }
        .prefs table:has(input[name^=pref_mediadirs]) td { min-width: 0; }
        .prefs table:has(input[name^=pref_mediadirs]) tr:nth-child(2) { border-top: 0; margin-top: 0; padding-top: 0; }
        .prefs input[type=text] ~ input[type=text] { margin-top: 6px; }
        .prefs input[type=radio] + input[type=text] { width: calc(100% - 40px); margin: 0 0 6px; }
        .prefs div.stdedit:has(> input[type=checkbox]) { display: flex; align-items: center; gap: 10px; }
        .prefs div.stdedit > label { flex: 1; margin: 0; color: #e4e4e4 !important; }
        .settingGroup:not(:has(.prefHead)) { margin-top: 12px !important; }
        .settingGroup:not(:has(.prefHead)) > .prefHelp { top: 8px !important; right: 12px; }
        #content :not(.selectorMarker) > .browsedbListItem { margin: 0 0 8px; border: 1px solid #1c1c1c; border-radius: 18px; }
        #playerbox > div { height: auto !important; padding-bottom: 2px !important; }
        .lg-help-page #inner_header { display: none !important; }
        .lg-help-page .homeMenuItem { margin: 0 12px 8px; padding: 0 14px !important; border: 1px solid #1c1c1c; border-radius: 12px; }
        html.lg-frame, html.lg-frame body, html.lg-frame body.x-border-layout-ct { height: 100% !important; }
        html.lg-frame body { display: flex; flex-direction: column; margin: 0; overflow: hidden; }
        html.lg-frame #background, html.lg-frame .inner_top, html.lg-frame .inner_bottom { display: none !important; }
        html.lg-frame .x-border-panel { position: static !important; flex: none; width: 100% !important; height: auto !important; }
        html.lg-frame .x-border-layout-ct, html.lg-frame .x-panel-bwrap, html.lg-frame .x-panel-body { width: 100% !important; height: auto !important; }
        html.lg-frame .x-border-panel:has(#maincontent), html.lg-frame .x-panel-bwrap:has(#maincontent), html.lg-frame .x-panel-body:has(#maincontent) { display: flex; flex: 1; flex-direction: column; min-height: 0; }
        html.lg-frame #maincontent { flex: 1; min-height: 0; height: auto !important; }
        html.lg-frame #header { height: 58px !important; padding-left: 66px !important; border-bottom: 1px solid #141414; }
        html.lg-frame #lg-back { top: 10px; width: 38px; height: 38px; padding: 8px; }
        html.lg-frame #inner_header { min-height: 0; padding: 14px 12px 8px !important; }
        html.lg-frame #settingsTabs { min-height: 30px; }
        html.lg-frame #infoTab, html.lg-frame #inner_footer { display: none !important; }
        .buttonbar { background: #000 !important; border-top: 1px solid #141414; }
        #lg-save { position: fixed; top: 12px; right: 12px; z-index: 20; display: none; align-items: center; gap: 6px; height: 34px; padding: 0 13px 0 10px; border: 1px solid #222; border-radius: 12px; background: #0d0d0d; color: #777; font: 12px monospace; transition: background .2s, color .2s, border-color .2s, transform .1s; }
        #lg-save svg { width: 16px; height: 16px; }
        #lg-save.lg-changed { background: ${accent}; border-color: ${accent}; color: #000; }
        #lg-save.lg-saved { color: ${accent}; border-color: ${accent}; }
        #lg-save:active { transform: scale(.94); }
        .prefs:has(> input[type=radio] + input[type=text]) { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px 10px; align-items: center; }
        .prefs:has(> input[type=radio] + input[type=text]) > br { display: none; }
        .prefs:has(> input[type=radio] + input[type=text]) > * { grid-column: 1 / -1; margin: 0 !important; }
        .prefs:has(> input[type=radio] + input[type=text]) > input[type=radio] { grid-column: 1; }
        .prefs:has(> input[type=radio] + input[type=text]) > input[type=radio] + input[type=text] { grid-column: 2; width: 100% !important; }
        div.agreementBox { width: 100% !important; box-sizing: border-box; }
        #pluginButtonBar { display: flex; flex: 1; align-items: center; gap: 8px; box-sizing: border-box; min-width: 0; }
        #toolbar.buttonbar:has(#pluginButtonBar) > table:not(:has(#pluginButtonBar)) { display: none; }
        #toolbar.buttonbar:has(#pluginButtonBar) { justify-content: flex-start; padding: 8px 12px !important; }
        #toolbar.buttonbar:has(#pluginButtonBar) td { display: block; padding: 0; text-align: left !important; }
        #pluginButtonBar #filterChooser, #pluginButtonBar #filterChooser table { display: block; margin: 0; }
        #pluginButtonBar #viewToggle { display: none; }
        #pluginButtonBar > span:last-child { display: flex; flex: 1; font-size: 0; }
        #pluginButtonBar #filterInput { flex: 1; min-width: 0; height: 40px !important; font-size: 12px; }
        #toolbar.buttonbar:has(#pluginButtonBar) table, #toolbar.buttonbar:has(#pluginButtonBar) tbody, #toolbar.buttonbar:has(#pluginButtonBar) tr, #toolbar.buttonbar:has(#pluginButtonBar) td { width: 100%; }
        div.pluginList { display: flex !important; flex-direction: column; gap: 8px !important; }
        div.pluginList[style*="none"] { display: none !important; }
        .pluginList ul { display: contents !important; }
        .pluginList li.thumbwrap { list-style: none; max-width: none !important; margin: 0 !important; padding: 14px !important; border: 1px solid #1c1c1c !important; border-radius: 18px !important; }
        .pluginList .pluginItem div { padding: 0 !important; }
        .pluginList .pluginItem > div:first-child > div { display: flex; align-items: center; gap: 12px; }
        .pluginList .pluginItem > div:first-child img { width: 30px !important; height: 30px !important; flex: none; border: 0 !important; border-radius: 8px; padding: 0 !important; }
        .pluginList img.pluginFallbackIcon { background: none !important; filter: invert(0.75); }
        .pluginList label.headerLabel { display: flex !important; flex: 1; min-width: 0; align-items: center; gap: 10px; line-height: 1.5; font-size: 12px; }
        .pluginList label.headerLabel input { order: 2; margin: 0 0 0 auto; }
        .pluginList label.headerLabel img { display: none; }
        .pluginList .pluginDesc { margin-top: 10px; color: #777; font-size: 11px; line-height: 1.6; }
        .pluginList .pluginDesc, .pluginList .pluginFooter { max-height: none !important; overflow: visible !important; }
        .pluginList .pluginDescLong::before { display: none !important; }
        .pluginList .pluginFooter { margin-top: 10px; color: #555; font-size: 11px; }
        .pluginList .pluginFooter img { display: none; }
        .pluginList .pluginFooter a { margin-right: 12px; color: ${accent} !important; }
        #pluginButtonBar #filterChooser { display: flex; height: 40px; }
        #pluginButtonBar #filterChooser { padding: 0 !important; top: 0 !important; }
        #pluginButtonBar #filterChooser table { margin: 0 !important; }
        #pluginButtonBar #filterChooser td:has(> i) { display: none !important; }
        #pluginButtonBar #filterChooser em { display: block; margin: 0 !important; height: 40px; }
        #pluginButtonBar #filterChooser button { margin: 0; height: 40px !important; }
        #pluginButtonBar #filterChooser { flex: none; width: 138px !important; }
        #pluginButtonBar #filterChooser table { width: 138px !important; }
        #pluginButtonBar #filterChooser button { width: 138px !important; padding: 0 8px !important; font-size: 11px !important; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        #pluginButtonBar #filterChooser > select { box-sizing: border-box; width: 138px; height: 40px; margin: 0; padding: 0 8px; border: 1px solid #222; border-radius: 12px; background: #0d0d0d; color: #eee; font: 11px "JetBrains Mono", "Roboto Mono", monospace; }
        #pluginButtonBar #filterInput { box-sizing: border-box; border: 1px solid #222 !important; border-radius: 12px; background: #0d0d0d !important; color: #eee !important; padding: 0 12px !important; }
        .x-slider-horz, .x-slider-end, .x-slider-inner { height: 24px !important; background: none !important; padding: 0 !important; }
        .x-slider-horz { width: 100% !important; margin-bottom: 8px; }
        .x-slider-end { width: 100%; }
        .x-slider-inner { position: relative; width: auto !important; margin-right: 14px; }
        .x-slider-inner::before { content: ""; position: absolute; top: 10px; left: 0; right: -14px; height: 4px; border-radius: 2px; background: #222; }
        .x-slider-thumb { top: 5px !important; width: 14px !important; height: 14px !important; border-radius: 7px; background: ${accent} !important; }
        #libraryInfo, #infoTab.infoTab:not(.buttonbar) { display: none !important; }
        .lg-view.lg-right .x-panel:has(#rightcontent) { height: auto !important; }
        .lg-view.lg-right .x-panel:has(#rightcontent) > .x-panel-bwrap { height: 100% !important; }
        .prefs:has(> input.selectFolder), .prefs:has(> input[class*=selectFile]) { font-size: 0; }
        table:has(#playerSelector), table:has(#playerSelector) > tbody, table:has(#playerSelector) table, table:has(#playerSelector) table tbody { display: block; width: 100% !important; }
        table:has(> tbody > tr > td > #playerSelector) { box-sizing: border-box; width: 100% !important; margin: 0; }
        table:has(> tbody > tr > td > #playerSelector) > tbody > tr { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        table:has(> tbody > tr > td > #playerSelector) > tbody > tr > td { display: block; min-width: 0; padding: 0; }
        #playerSelector table tr, #settingsSelector table tr { display: flex; }
        #playerSelector td, #settingsSelector td { display: block; padding: 0; }
        #playerSelector td.x-btn-ml, #playerSelector td.x-btn-mr, #settingsSelector td.x-btn-ml, #settingsSelector td.x-btn-mr { display: none; }
        #playerSelector td.x-btn-mc, #settingsSelector td.x-btn-mc { flex: 1; min-width: 0; }
        #playerSelector em, #settingsSelector em, #playerSelector button, #settingsSelector button { display: block; width: 100% !important; margin: 0 !important; }
        .prefs > input[type=submit]:only-child, .prefs > input[type=button]:only-child { width: 100%; height: 40px !important; }
        body.help { box-sizing: border-box; margin: 0; padding: 0 14px 20px; font-size: 12px; line-height: 1.7; }
        body.help h2 { margin: 18px 6px 8px !important; font-size: 11px; font-weight: normal; color: #666 !important; text-transform: lowercase; }
        body.help ul, body.help ol { margin: 0; padding: 12px 14px 12px 30px; border: 1px solid #1c1c1c; border-radius: 18px; }
        body.help .homeMenuItem { margin: 0 0 8px; padding: 0 14px !important; border: 1px solid #1c1c1c !important; border-radius: 12px; font-weight: normal; }
        body.help a { color: ${accent} !important; }
        body.help .homeMenuItem a { color: #e4e4e4 !important; }
        body.help img { max-width: 100%; height: auto; }
        body.help pre, body.help table { display: block; max-width: 100%; overflow-x: auto; }
        :root { color-scheme: dark; }
        iframe { background: #000 !important; color-scheme: dark; }
        .lg-settings.lg-brand #header { justify-content: flex-start; gap: 10px; height: 56px !important; padding: 0 16px !important; }
        .lg-brand #header::before { content: ""; width: 30px; height: 22px; background: ${logo} center / contain no-repeat; }
        .lg-brand #header::after { content: "lyrion go"; font-size: 16px; color: #e4e4e4; }
        .lg-settings.lg-brand #header > :not(:has(button, input, table)):not(button, input, table) { display: none !important; }
        html.lg-frame.lg-brand body { box-sizing: border-box; padding-bottom: 64px; }
        .prefs:has(> input.selectFolder), .prefs:has(> input[class*=selectFile]), .prefs:has(> select + input[type=submit]) { display: flex; flex-direction: column; gap: 10px; }
        .prefs:has(> input.selectFolder) > br, .prefs:has(> input[class*=selectFile]) > br, .prefs:has(> select + input[type=submit]) > br { display: none; }
        .prefs > input.selectFolder ~ input[type=button], .prefs > input[class*=selectFile] ~ input[type=button], .prefs > select + input[type=submit] { width: 100%; height: 40px !important; margin: 0 !important; }
        .prefs > input.selectFolder, .prefs > input[class*=selectFile], .prefs > select, .prefs > select + input[type=submit] { flex: none; min-height: 40px; }
        .prefs > #progressLink { text-align: center; font-size: 11px; color: #777 !important; }
        @keyframes lg-right { from { transform: translateX(32px); opacity: 0; } }
        @keyframes lg-left { from { transform: translateX(-32px); opacity: 0; } }
        html.lg-frame-page body { animation: lg-right .2s ease-out; }
        html.lg-from-right .lg-view, html.lg-from-right #maincontent, html.lg-from-right #inner_header { animation: lg-right .2s ease-out; }
        html.lg-from-left .lg-view, html.lg-from-left #maincontent, html.lg-from-left #inner_header { animation: lg-left .2s ease-out; }
        @media (min-width: 600px) {
            #lg-nav, html.lg-web #lg-nav { top: 57px; right: auto; bottom: 0; width: 84px; height: auto; grid-auto-flow: row; grid-auto-columns: auto; grid-auto-rows: 68px; align-content: start; justify-content: stretch; padding-top: 8px; border-top: 0; border-right: 1px solid #141414; }
            .lg-view { left: 85px !important; bottom: 0 !important; }
            html.lg-frame.lg-brand body { padding-bottom: 0; }
            html.lg-frame.lg-brand #inner_header, html.lg-frame.lg-brand #maincontent { box-sizing: border-box; padding-left: 85px !important; }
            #settingsForm { box-sizing: border-box; max-width: 760px; margin-left: auto !important; margin-right: auto !important; }
            .lg-view.lg-right #rightcontent { box-sizing: border-box; max-width: 640px; margin: 0 auto !important; }
            #settingsForm { width: 100%; }
            html.lg-frame.lg-brand #settingsTabs { max-width: 736px; margin: 0 auto !important; }
        }
        html.lg-boot body { visibility: hidden; }
        html.lg-web a[href*="settings/"], html.lg-web #settingsBtn, html.lg-web #settingsSelector { display: none !important; }
    ` + icons;

    function style(doc) {
        if (!doc.head) return;
        if (!doc.getElementById("lg-style")) {
            const element = doc.createElement("style");
            element.id = "lg-style";
            element.textContent = theme === "white" ? paint(css).replace("color-scheme: dark", "color-scheme: light").replace("color-scheme: dark", "color-scheme: light").replace("invert(0.75)", "invert(0.25)") : css;
            doc.head.appendChild(element);
        }
        if (doc.defaultView.location.search.includes("page=help")) doc.documentElement.classList.add("lg-help-page");
        doc.querySelectorAll("iframe").forEach(frame => {
            try {
                if (frame.contentDocument) style(frame.contentDocument);
            } catch (e) {}
        });
    }

    function button(id, icon, label, action) {
        const element = document.createElement("button");
        element.id = id;
        element.setAttribute("aria-label", label);
        element.innerHTML = paint(svg(icon));
        element.onclick = action;
        document.body.appendChild(element);
        return element;
    }

    const order = ["library", "playing", "settings", "server"];
    let current = "library";

    const stored = () => {
        try {
            return (app ? LyrionHost.tab() : sessionStorage.getItem("lg-tab")) || "library";
        } catch (e) {
            return "library";
        }
    };

    const remember = tab => {
        try {
            if (app) LyrionHost.setTab(tab);
            else sessionStorage.setItem("lg-tab", tab);
        } catch (e) {}
    };

    function slide(from, to) {
        const root = document.documentElement;
        root.classList.remove("lg-from-left", "lg-from-right");
        if (from === to) return;
        void root.offsetWidth;
        const name = order.indexOf(to) > order.indexOf(from) ? "lg-from-right" : "lg-from-left";
        root.classList.add(name);
        setTimeout(() => root.classList.remove(name), 220);
    }

    function mark(tab) {
        current = tab;
        remember(tab);
        document.querySelectorAll("#lg-nav button").forEach(element => element.classList.toggle("lg-on", element.dataset.tab === tab));
    }

    window.lyrionTab = mark;

    let stale = 0;

    const settingsOpen = () => !!document.querySelector("#lg-settings.lg-open");

    function settingsFrame() {
        let frame = document.getElementById("lg-settings");
        if (frame) return frame;
        frame = document.createElement("iframe");
        frame.id = frame.name = "lg-settings";
        const link = document.getElementById("settingsBtn");
        frame.src = link && link.href ? link.href : "/settings/index.html";
        document.body.appendChild(frame);
        return frame;
    }

    function openSettings() {
        const frame = settingsFrame();
        clearTimeout(stale);
        frame.classList.add("lg-open");
        slide(current, "settings");
        mark("settings");
    }

    function closeSettings() {
        if (!settingsOpen()) return;
        const frame = settingsFrame();
        frame.classList.remove("lg-open");
        stale = setTimeout(() => {
            const content = frame.contentDocument && frame.contentDocument.getElementById("maincontent");
            if (content && content.contentDocument && !edited(content.contentDocument)) frame.contentWindow.location.reload();
        }, 30000);
    }

    const view = name => {
        closeSettings();
        slide(current, name);
        document.documentElement.dataset.view = name;
        mark(name);
        window.dispatchEvent(new Event("resize"));
    };

    function navigation() {
        const home = !!document.getElementById("leftcontent");
        const settings = location.pathname.startsWith("/settings/");
        const hide = () => window.lyrionPanelHide && window.lyrionPanelHide();
        const show = tab => {
            hide();
            if (home) return view(tab);
            remember(tab);
            location.href = "/";
        };
        const nav = document.createElement("nav");
        nav.id = "lg-nav";
        [
            ["library", "Library", () => show("library")],
            ["playing", "Playing", () => show("playing")],
            ["settings", "Settings", () => {
                hide();
                if (home) return openSettings();
                if (settings) return mark("settings");
                remember("settings");
                const link = document.getElementById("settingsBtn");
                location.href = link ? link.href : "/settings/index.html";
            }],
            ["server", "Server", () => window.lyrionGo && window.lyrionGo()]
        ].filter(([tab]) => app || order.indexOf(tab) < 2).forEach(([tab, label, action]) => {
            const element = document.createElement("button");
            element.dataset.tab = tab;
            element.innerHTML = `<span>${svg(tab).replace('stroke="#ddd"', 'stroke="currentColor"')}</span>${label}`;
            element.onclick = action;
            nav.appendChild(element);
        });
        document.body.appendChild(nav);
    }

    function scale() {
        const short = Math.min(screen.width, screen.height);
        const root = document.documentElement;
        const meta = document.querySelector("meta[name=viewport]") || document.head.appendChild(document.createElement("meta"));
        meta.name = "viewport";
        if (short < 600) {
            const factor = Math.min(1.15, Math.max(0.85, short / 390));
            meta.content = `width=${Math.round(screen.width / factor)}, user-scalable=no`;
            root.style.zoom = "";
        } else {
            meta.content = "width=device-width, initial-scale=1";
            const factor = Math.min(1.35, Math.max(1, Math.min(screen.width / 1440, screen.height / 800)));
            root.style.zoom = factor > 1.01 ? factor : "";
        }
    }

    function mainPage() {
        const outer = id => document.getElementById(id).closest(".x-border-panel").parentElement.closest(".x-border-panel");
        outer("leftcontent").classList.add("lg-view", "lg-left");
        outer("rightcontent").classList.add("lg-view", "lg-right");
        document.getElementById("header").closest(".x-border-panel").classList.add("lg-header");

        button("lg-help", "help", "Help", () => location.href = "/html/docs/help.html");

        navigation();
        idle();

        document.querySelector(".lg-right").addEventListener("click", event => {
            if (event.target.closest('a[target="browser"]')) view("library");
        }, true);

        window.lyrionShow = view;
        const saved = stored();
        document.documentElement.dataset.view = saved === "playing" ? "playing" : "library";
        current = saved;
        window.dispatchEvent(new Event("resize"));
        if (app && saved === "settings") openSettings();
        else mark(saved);
        if (app && saved === "server" && window.lyrionGo) window.lyrionGo(true);
        if (app) setTimeout(settingsFrame, 1200);
    }

    function idle() {
        const title = document.getElementById("ctrlCurrentTitle");
        if (!title) return;
        const update = () => document.documentElement.classList.toggle("lg-idle", !title.textContent.trim());
        new MutationObserver(update).observe(title, { childList: true, characterData: true, subtree: true });
        update();
    }

    function settingsPage(title) {
        if (document.getElementById("maincontent")) document.documentElement.classList.add("lg-frame");
        document.documentElement.style.setProperty("--title", JSON.stringify(title));
        document.documentElement.classList.add("lg-settings");
        if (title === "Settings" && app) {
            document.documentElement.classList.add("lg-brand");
            if (!embedded) {
                navigation();
                mark("settings");
            }
        } else {
            button("lg-back", "back", "Back", () => location.href = "/");
        }
        if (document.getElementById("maincontent")) {
            const save = button("lg-save", "check", "Save changes", () => {
                const target = document.querySelector("#save button");
                if (!target) return;
                target.click();
                savedUntil = Date.now() + 1500;
                saveState();
            });
            save.innerHTML = svg("check", "currentColor") + "<span></span>";
        }
        document.addEventListener("click", event => {
            if (event.target.closest("table.x-btn, button") && /^close$/i.test(event.target.textContent.trim())) {
                if (embedded) {
                    event.preventDefault();
                    event.stopPropagation();
                    window.parent.lyrionShow("library");
                } else {
                    location.href = "/";
                }
            }
        }, true);
    }

    function trim(doc) {
        doc.querySelectorAll(".prefs").forEach(box => {
            const last = box.lastChild;
            if (last && last.nodeType === 3 && !last.textContent.trim()) last.remove();
        });
        const filter = doc.getElementById("filterInput");
        if (filter) filter.placeholder = "search plugins";
        themeSetting(doc);
        doc.querySelectorAll("iframe").forEach(frame => {
            if (frame.contentDocument) trim(frame.contentDocument);
        });
    }

    function edited(doc) {
        return [...doc.querySelectorAll("form input, form textarea, form select")].some(field => {
            if (field.tagName === "SELECT") {
                const options = [...field.options];
                if (field.multiple || options.some(option => option.defaultSelected)) return options.some(option => option.selected !== option.defaultSelected);
                return field.selectedIndex > 0;
            }
            if (field.type === "checkbox" || field.type === "radio") return field.checked !== field.defaultChecked;
            if (["hidden", "submit", "button", "file", "reset"].includes(field.type)) return false;
            return field.value !== field.defaultValue;
        });
    }

    let savedUntil = 0;

    function saveState() {
        const element = document.getElementById("lg-save");
        if (!element) return;
        const frame = document.getElementById("maincontent");
        const saved = Date.now() < savedUntil;
        const changed = !saved && !!(frame && frame.contentDocument && edited(frame.contentDocument));
        const fields = frame && frame.contentDocument && frame.contentDocument.querySelector("select, textarea, input:not([type=hidden]):not([type=submit]):not([type=button])");
        element.style.display = fields && document.querySelector("#save button") ? "flex" : "none";
        element.classList.toggle("lg-changed", changed);
        element.classList.toggle("lg-saved", saved);
        const label = saved ? "saved" : "save";
        if (element.lastChild.textContent !== label) element.lastChild.textContent = label;
    }

    function themeSetting(doc) {
        const skin = doc.getElementById("skin");
        const section = skin && (skin.closest(".settingSection") || skin.closest(".settingGroup"));
        if (!section || doc.getElementById("lg-theme")) return;
        const copy = section.cloneNode(true);
        copy.querySelector(".prefHead").textContent = "Themes";
        copy.querySelectorAll(".prefDesc, img").forEach(element => element.remove());
        const select = copy.querySelector("select");
        select.id = "lg-theme";
        select.name = "lg_theme";
        select.textContent = "";
        const applied = doc.documentElement.dataset.lgTheme || "black";
        [["black", "Black"], ["white", "White"]].forEach(([value, label]) => {
            select.add(new doc.defaultView.Option(label, value, value === applied, value === applied));
        });
        section.after(copy);
        window.top.lyrionTheme?.(applied);
    }

    function browse(doc) {
        const browser = app && (doc.defaultView.SqueezeJS?.UI?.FilesystemBrowser || doc.defaultView.FilesystemBrowser);
        if (browser && !browser.lyrion) {
            browser.lyrion = true;
            browser.show = (field, filter) => {
                const input = doc.getElementById(field);
                LyrionHost.pick(field, filter || "", input ? input.value : "");
            };
        }
        doc.querySelectorAll("iframe").forEach(frame => {
            if (frame.contentDocument && frame.contentDocument.defaultView) browse(frame.contentDocument);
        });
    }

    window.lyrionPicked = (field, path) => {
        const find = doc => doc.getElementById(field) || [...doc.querySelectorAll("iframe")]
            .map(frame => frame.contentDocument && find(frame.contentDocument))
            .find(Boolean);
        const input = find(document);
        if (!input) return;
        input.value = path;
        ["input", "change", "blur"].forEach(type => input.dispatchEvent(new Event(type)));
    };

    function crumbs() {
        const frame = document.getElementById("leftcontent");
        const list = frame && frame.contentDocument && frame.contentDocument.getElementById("crumblist");
        if (!list) return;
        list.childNodes.forEach(node => {
            if (node.nodeType === 3 && node.textContent.includes(">")) node.textContent = node.textContent.replace(">", "/");
        });
        list.querySelectorAll("a").forEach(link => {
            if (link.textContent.trim()) return;
            if (link.previousSibling && link.previousSibling.nodeType === 3) link.previousSibling.remove();
            link.remove();
        });
    }

    function artwork() {
        const image = document.querySelector("#ctrlCurrentArt img");
        const source = image && image.getAttribute("src");
        if (source && /cover_96x96/.test(source)) {
            image.removeAttribute("srcset");
            image.src = source.replace("cover_96x96", "cover_600x600");
        }
    }

    style(document);
    if (window.top !== window && !embedded) {
        try {
            if (window.top.document.documentElement.classList.contains("lg-ready")) document.documentElement.classList.add("lg-frame-page");
        } catch (e) {}
        document.addEventListener("DOMContentLoaded", () => {
            style(document);
            trim(document);
        });
        return;
    }

    if (!embedded) {
        window.lyrionTheme = next => {
            if (next === theme) return;
            if (app) LyrionHost.setTheme(next);
            location.reload();
        };
        if (app) LyrionHost.setTheme(theme);
        scale();
        window.addEventListener("orientationchange", () => setTimeout(scale, 200));
    }

    const root = document.documentElement;
    root.classList.add("lg-boot");
    if (!app) root.classList.add("lg-web");

    window.lyrionWebBack = () => {
        if (settingsOpen() || root.dataset.view === "playing") {
            view("library");
            return true;
        }
        return false;
    };

    function start() {
        if (location.pathname.startsWith("/settings/")) settingsPage("Settings");
        else if (location.pathname.startsWith("/html/docs/help")) settingsPage("Help");
        else if (document.getElementById("leftcontent")) mainPage();
        style(document);
        root.classList.remove("lg-boot");
        if (!embedded) setTimeout(() => root.classList.add("lg-ready"), 1500);

        setInterval(() => {
            style(document);
            artwork();
            crumbs();
            trim(document);
            browse(document);
            saveState();
        }, 300);
    }

    window.addEventListener("load", () => {
        const main = !/^\/(settings\/|html\/docs\/)/.test(location.pathname);
        const since = Date.now();
        const wait = () => {
            const panels = ["leftcontent", "rightcontent"].every(id => document.getElementById(id)?.closest(".x-border-panel"));
            if (!main || panels || Date.now() - since > 4000) start();
            else setTimeout(wait, 30);
        };
        wait();
    });
})();
