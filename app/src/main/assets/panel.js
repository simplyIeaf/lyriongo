(function () {
    if (window.top !== window || document.getElementById("lyrion-go")) return;

    const offline = location.protocol === "file:";
    const theme = document.documentElement.dataset.lgTheme || LyrionHost.theme();
    const paint = text => theme !== "white" ? text : text.replace(/(#|%23)([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (match, mark, hex) => {
        const full = (hex.length === 3 ? hex.replace(/./g, "$&$&") : hex).toLowerCase();
        if (full === "c6fd9c") return mark + "3f7d1f";
        if (full === "142010") return mark + "e5f4da";
        const value = parseInt(full.slice(0, 2), 16);
        if (full !== full.slice(0, 2).repeat(3)) return match;
        const flipped = value >= 85 && value <= 160 ? Math.round((255 - value) * 0.8) : 255 - value;
        return mark + flipped.toString(16).padStart(2, "0").repeat(3);
    });
    if (offline) document.body.style.background = theme === "white" ? "#fff" : "#000";
    const host = document.createElement("div");
    host.id = "lyrion-go";
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: "open" });

    root.innerHTML = paint(`
<style>
    * { box-sizing: border-box; font-family: "JetBrains Mono", "Roboto Mono", monospace; -webkit-tap-highlight-color: transparent; }
    [hidden] { display: none !important; }
    svg { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    button { display: flex; align-items: center; justify-content: center; background: #0d0d0d; color: #ddd; border: 1px solid #222; border-radius: 12px; font-size: 12px; }
    button:active { background: #1a1a1a; }
    button:disabled { color: #3a3a3a; border-color: #141414; background: #050505; }
    #panel { position: fixed; inset: 0; z-index: 40000; background: #000; color: #ddd; overflow: auto; padding: 0 12px 78px; }
    #panel > header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 10px; height: 56px; margin: 0 -12px 12px; padding: 0 16px; background: #000; border-bottom: 1px solid #141414; font-size: 16px; }
    .wrap { max-width: 520px; margin: 0 auto; }
    .logo { width: 30px; height: 22px; fill: #c6fd9c; stroke: none; }
    .slide { animation: in .2s ease-out; }
    @keyframes in { from { transform: translateX(32px); opacity: 0; } }
    #empty { display: flex; flex-direction: column; justify-content: center; min-height: calc(100% - 68px); padding: 0 14px 12px; text-align: center; }
    #empty .value { margin: 8px 0 18px; }
    #empty button { width: 100%; height: 44px; background: #c6fd9c; border-color: #c6fd9c; color: #000; }
    nav { position: fixed; left: 0; right: 0; bottom: 0; height: 64px; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; background: #000; border-top: 1px solid #141414; z-index: 40001; }
    nav button { flex-direction: column; gap: 3px; border: 0; border-radius: 0; background: none; color: #6f6f6f; font-size: 11px; }
    nav button span { display: flex; padding: 3px 16px; border-radius: 14px; }
    nav button svg { width: 22px; height: 22px; }
    nav button.on { color: #c6fd9c; }
    nav button.on span { background: #142010; }
    #update { position: fixed; inset: 0; z-index: 50000; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(0, 0, 0, .7); color: #e4e4e4; }
    #update .box { width: 100%; max-width: 320px; padding: 20px; border: 1px solid #222; border-radius: 18px; background: #0a0a0a; font-size: 13px; line-height: 1.6; text-align: center; }
    #update .choices { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
    #update button { height: 40px; }
    #update #yes { background: #c6fd9c; border-color: #c6fd9c; color: #000; }
    @media (min-width: 600px) {
        #panel { padding: 0 12px 24px 97px; }
        #panel > header { margin-left: -97px; }
        nav { top: 57px; right: auto; width: 84px; height: auto; grid-auto-flow: row; grid-auto-columns: auto; grid-auto-rows: 68px; align-content: start; padding-top: 8px; border-top: 0; border-right: 1px solid #141414; }
    }
    .card { border: 1px solid #1c1c1c; border-radius: 18px; margin-bottom: 10px; padding: 0 14px; }
    #status { padding: 18px 14px 14px; text-align: center; transition: border-color .2s; }
    #status.on { border-color: #c6fd9c; }
    .line { display: flex; justify-content: center; align-items: center; gap: 10px; font-size: 18px; }
    .dot { width: 9px; height: 9px; border-radius: 5px; background: #444; flex: none; }
    .on .dot { background: #c6fd9c; }
    .busy .dot { background: #e5c07b; }
    .bad .dot { background: #e06c75; }
    .actions { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 18px; }
    .actions button { flex-direction: column; gap: 6px; height: 64px; }
    .actions button:first-child:not(:disabled) { background: #c6fd9c; border-color: #c6fd9c; color: #000; }
    h2 { margin: 18px 6px 8px; font-size: 11px; font-weight: normal; color: #666; }
    .row { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 10px 0; font-size: 13px; }
    .row + .row { border-top: 1px solid #131313; }
    .row > svg { color: #c6fd9c; }
    .text { flex: 1; min-width: 0; }
    .value { color: #6f6f6f; font-size: 11px; margin-top: 4px; overflow-wrap: anywhere; }
    .value:empty { display: none; }
    .row button { padding: 9px 12px; }
    input[type=number] { width: 76px; background: #0d0d0d; color: #ddd; border: 1px solid #222; border-radius: 12px; padding: 9px; font-size: 13px; text-align: center; outline: none; }
    input[type=number]:focus { border-color: #c6fd9c; }
    input[type=checkbox] { appearance: none; -webkit-appearance: none; flex: none; position: relative; width: 44px; height: 26px; margin: 0; border-radius: 13px; background: #1c1c1c; transition: background .15s; }
    input[type=checkbox]::after { content: ""; position: absolute; top: 4px; left: 4px; width: 18px; height: 18px; border-radius: 9px; background: #777; transition: transform .15s; }
    input[type=checkbox]:checked { background: #c6fd9c; }
    input[type=checkbox]:checked::after { background: #000; transform: translateX(18px); }
</style>
<div id="panel" hidden>
    <header><svg class="logo" viewBox="209 327 840 627"><rect x="209" y="586" width="34" height="104" rx="17"/><rect x="297" y="474" width="34" height="324" rx="17"/><rect x="389" y="367" width="34" height="541" rx="17"/><rect x="478" y="536" width="34" height="204" rx="17"/><rect x="568" y="475" width="34" height="325" rx="17"/><rect x="656" y="327" width="34" height="626" rx="17"/><rect x="747" y="423" width="34" height="435" rx="17"/><rect x="836" y="533" width="34" height="210" rx="17"/><rect x="926" y="409" width="34" height="464" rx="17"/><rect x="1015" y="586" width="34" height="106" rx="17"/></svg><span>lyrion go</span></header>
<div class="wrap" id="empty" hidden><div>Server is stopped</div><div class="value">Start it to open your library</div><button id="quick">start server</button></div>
<div class="wrap" id="server">
    <div class="card" id="status">
        <div class="line"><span class="dot"></span><span id="state"></span></div>
        <div class="value" id="address"></div>
        <div class="actions">
            <button id="start"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>start</button>
            <button id="stop"><svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>stop</button>
            <button id="restart"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5M17.5 3.5V7.5H13.5"/></svg>restart</button>
        </div>
    </div>
    <h2>library</h2>
    <div class="card">
        <div class="row"><svg viewBox="0 0 24 24"><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg><div class="text">Music folder<div class="value" id="folder"></div></div><button id="pick">change</button></div>
        <div class="row" id="files"><svg viewBox="0 0 24 24"><path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4"/></svg><div class="text">File access<div class="value">Needed for the LyrionGo folder and your music</div></div><button id="allowFiles">allow</button></div>
    </div>
    <h2>server</h2>
    <div class="card">
        <div class="row"><svg viewBox="0 0 24 24"><path d="M9 3.5V8M15 3.5V8M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5v4"/></svg><div class="text">Port<div class="value">Applies after a restart</div></div><input id="port" type="number" min="1024" max="65535"></div>
        <label class="row"><svg viewBox="0 0 24 24"><path d="M12 3.5V12M7 6.5a8 8 0 1 0 10 0"/></svg><div class="text">Start on boot</div><input id="boot" type="checkbox"></label>
        <label class="row"><svg viewBox="0 0 24 24"><rect x="3.5" y="7.5" width="15" height="9" rx="2"/><path d="M21 10.5v3M11.5 9.5l-2 3h4l-2 3"/></svg><div class="text">Disable battery optimisation<div class="value">Keeps the server alive in the background</div></div><input id="battery" type="checkbox"></label>
    </div>
</div></div>
<nav hidden></nav>
<div id="update" hidden><div class="box"><div>Update available, would you like to update?</div><div class="choices"><button id="yes">Yes</button><button id="no">No</button></div></div></div>`);

    const $ = id => root.getElementById(id);
    const names = {
        STOPPED: "Stopped",
        INSTALLING: "Setting up, first run takes a few minutes",
        STARTING: "Starting",
        RUNNING: "Running",
        STOPPING: "Stopping",
        FAILED: "Failed"
    };
    const tones = { INSTALLING: "busy", STARTING: "busy", STOPPING: "busy", RUNNING: "on", FAILED: "bad" };

    function refresh() {
        if ($("panel").hidden) return;
        const nav = root.querySelector("nav");
        const s = JSON.parse(LyrionHost.status());
        const idle = s.state === "STOPPED" || s.state === "FAILED";
        $("status").className = "card " + (tones[s.state] || "");
        $("state").textContent = names[s.state];
        $("address").textContent = s.state === "RUNNING" ? s.address : s.state === "FAILED" ? s.error : "";
        $("start").disabled = !idle;
        $("stop").disabled = idle || s.state === "STOPPING";
        $("restart").disabled = s.state !== "RUNNING";
        $("folder").textContent = s.folder;
        if (root.activeElement !== $("port")) $("port").value = s.port;
        $("boot").checked = s.boot;
        $("battery").checked = s.battery;
        $("files").hidden = s.files;
        $("quick").disabled = !idle;
        $("quick").textContent = idle ? "start server" : names[s.state].toLowerCase();
        nav.hidden = !offline;
    }

    const icons = {
        library: '<path d="M5 4v16M10 4v16M14.5 5l5 14.5"/>',
        playing: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>',
        settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
        server: '<rect x="4" y="4.5" width="16" height="6" rx="2"/><rect x="4" y="13.5" width="16" height="6" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>'
    };

    function animate(element) {
        element.classList.remove("slide");
        void element.offsetWidth;
        element.classList.add("slide");
    }

    function show(tab, moving) {
        const server = tab === "server";
        if (offline && !server && JSON.parse(LyrionHost.status()).state === "RUNNING") return;
        $("panel").hidden = false;
        $("server").hidden = !server;
        $("empty").hidden = server;
        root.querySelectorAll("nav button").forEach(element => element.classList.toggle("on", element.dataset.tab === tab));
        if (moving) animate($(server ? "server" : "empty"));
        refresh();
    }

    function hide() {
        $("panel").hidden = true;
    }

    window.lyrionGo = quiet => {
        show("server", !quiet);
        if (window.lyrionTab) window.lyrionTab("server");
    };
    window.lyrionPanelHide = hide;
    window.lyrionGoBack = () => {
        if (offline || $("panel").hidden) return false;
        hide();
        if (window.lyrionTab) window.lyrionTab(location.pathname.startsWith("/settings/") || document.querySelector("#lg-settings.lg-open") ? "settings" : document.documentElement.dataset.view || "library");
        return true;
    };

    Object.keys(icons).forEach(tab => {
        const element = document.createElement("button");
        element.dataset.tab = tab;
        element.innerHTML = `<span><svg viewBox="0 0 24 24">${icons[tab]}</svg></span>${tab[0].toUpperCase() + tab.slice(1)}`;
        element.onclick = () => {
            LyrionHost.setTab(tab);
            show(tab, true);
        };
        root.querySelector("nav").appendChild(element);
    });

    $("quick").onclick = () => LyrionHost.start();
    $("start").onclick = () => LyrionHost.start();
    $("stop").onclick = () => LyrionHost.stop();
    $("restart").onclick = () => LyrionHost.restart();
    $("pick").onclick = () => LyrionHost.pickFolder();
    $("allowFiles").onclick = () => LyrionHost.allowFiles();
    $("battery").onclick = event => {
        event.preventDefault();
        LyrionHost.toggleBattery();
    };
    $("port").onchange = () => LyrionHost.setPort(Number($("port").value) || 0);
    $("boot").onchange = () => LyrionHost.setBoot($("boot").checked);

    if (offline) show(LyrionHost.tab());
    else if (LyrionHost.tab() === "server") window.lyrionGo(true);
    const offer = () => $("update").hidden = !LyrionHost.update();
    $("yes").onclick = () => {
        LyrionHost.answerUpdate(true);
        offer();
    };
    $("no").onclick = () => {
        LyrionHost.answerUpdate(false);
        offer();
    };
    offer();
    setInterval(() => {
        offer();
        refresh();
    }, 500);
})();
