(function ()
{
    var source = "site";
    var busy = false;
    var installed = {};
    var status = document.getElementById("status");
    var list = document.getElementById("list");
    var siteButton = document.getElementById("source_site");
    var gitButton = document.getElementById("source_git");
    var form = document.getElementById("link_form");
    var linkUrl = document.getElementById("link_url");

    function desktop()
    {
        return window.AscDesktopEditor || null;
    }

    function apiRoot()
    {
        var value = window.CATALOG_API_URL || window.MACROS_API_URL || "https://r7.leaalex.ru";
        return String(value).replace(/\/$/, "");
    }

    function githubRepo()
    {
        return window.CATALOG_GITHUB || "leaalex/r7-office-plugin-macros-2.0";
    }

    function setStatus(text)
    {
        status.textContent = text || "";
    }

    function pluginTitle(item)
    {
        if (item.nameLocale && item.nameLocale.ru)
            return item.nameLocale.ru;
        return item.name || item.guid || "";
    }

    function readInstalled()
    {
        installed = {};
        var editor = desktop();
        if (!editor || !editor.GetInstallPlugins)
            return;
        var parsed;
        try { parsed = JSON.parse(editor.GetInstallPlugins()); }
        catch (e) { return; }
        for (var i = 0; i < parsed.length; i++)
        {
            var rows = (parsed[i] && parsed[i].pluginsData) || [];
            for (var j = 0; j < rows.length; j++)
            {
                var title = pluginTitle(rows[j]);
                if (title)
                    installed[title] = true;
                if (rows[j].name)
                    installed[rows[j].name] = true;
            }
        }
    }

    function knownInstalled(name)
    {
        if (installed[name])
            return true;
        if (name.indexOf("macros-ai") === 0)
            return !!installed["Макросы AI"] || !!installed["Macros AI"];
        if (name.indexOf("macros-2.0") === 0)
            return !!installed["Макросы 2.0"] || !!installed["Macros 2.0"];
        return false;
    }

    function render(items)
    {
        list.innerHTML = "";
        if (!items.length)
        {
            var empty = document.createElement("p");
            empty.className = "empty";
            empty.textContent = "Пакетов нет.";
            list.appendChild(empty);
            return;
        }
        items.forEach(function (item)
        {
            var card = document.createElement("article");
            card.className = "card";
            var text = document.createElement("div");
            var title = document.createElement("strong");
            title.textContent = item.name;
            var detail = document.createElement("span");
            detail.textContent = item.detail || "";
            text.appendChild(title);
            text.appendChild(detail);
            if (knownInstalled(item.name))
            {
                var badge = document.createElement("span");
                badge.className = "badge";
                badge.textContent = "уже в Р7";
                text.appendChild(badge);
            }
            var button = document.createElement("button");
            button.type = "button";
            button.className = "install";
            button.textContent = knownInstalled(item.name) ? "Обновить" : "Установить";
            button.addEventListener("click", function ()
            {
                install(item.url, button);
            });
            card.appendChild(text);
            card.appendChild(button);
            list.appendChild(card);
        });
    }

    function install(url, button)
    {
        var editor = desktop();
        if (!editor || !editor.DownloadFiles || !editor.PluginInstall)
        {
            setStatus("Установка доступна в настольном Р7.");
            return;
        }
        if (busy)
            return;
        busy = true;
        if (button)
            button.disabled = true;
        setStatus("Скачиваю…");
        try
        {
            editor.DownloadFiles([url], [], function (saved, failed)
            {
                var path = saved && saved[url];
                if (!path && saved)
                {
                    var keys = Object.keys(saved);
                    if (keys.length)
                        path = saved[keys[0]];
                }
                if (!path)
                {
                    busy = false;
                    if (button)
                        button.disabled = false;
                    setStatus((failed && failed.length) ? "Не удалось скачать файл." : "Файл не сохранился.");
                    return;
                }
                setStatus("Устанавливаю…");
                try { editor.PluginInstall(path); }
                catch (e)
                {
                    busy = false;
                    if (button)
                        button.disabled = false;
                    setStatus("Р7 не принял файл.");
                    return;
                }
                busy = false;
                if (button)
                    button.disabled = false;
                readInstalled();
                setStatus("Готово. Полностью закройте Р7 и откройте снова.");
                load(true);
            });
        }
        catch (e)
        {
            busy = false;
            if (button)
                button.disabled = false;
            setStatus("Не удалось начать скачивание.");
        }
    }

    function loadSite()
    {
        var root = apiRoot();
        fetch(root + "/api/plugins").then(function (response)
        {
            if (!response.ok)
                throw new Error("bad");
            return response.json();
        }).then(function (items)
        {
            render((items || []).map(function (item)
            {
                return {
                    name: item.name || item.slug,
                    detail: (item.version ? "версия " + item.version + ". " : "") + (item.summary || ""),
                    url: root + "/api/plugins/" + encodeURIComponent(item.slug) + "/download"
                };
            }));
        }).catch(function ()
        {
            render([]);
            setStatus("Сайт не ответил: " + root);
        });
    }

    function loadGit()
    {
        var repo = githubRepo();
        fetch("https://api.github.com/repos/" + repo + "/releases/latest", {
            headers: { "Accept": "application/vnd.github+json" }
        }).then(function (response)
        {
            if (!response.ok)
                throw new Error("bad");
            return response.json();
        }).then(function (release)
        {
            var tag = release.tag_name || "";
            var assets = (release.assets || []).filter(function (asset)
            {
                return /\.plugin$/i.test(asset.name || "");
            });
            render(assets.map(function (asset)
            {
                var name = String(asset.name || "").replace(/\.plugin$/i, "");
                return {
                    name: name,
                    detail: tag ? "выпуск " + tag : "",
                    url: asset.browser_download_url
                };
            }));
        }).catch(function ()
        {
            render([]);
            setStatus("GitHub не отдал выпуск " + repo);
        });
    }

    function load(keepStatus)
    {
        readInstalled();
        if (!keepStatus)
            setStatus("");
        if (source === "git")
            loadGit();
        else
            loadSite();
    }

    function select(next)
    {
        source = next;
        siteButton.classList.toggle("on", next === "site");
        gitButton.classList.toggle("on", next === "git");
        load(false);
    }

    siteButton.addEventListener("click", function () { select("site"); });
    gitButton.addEventListener("click", function () { select("git"); });
    form.addEventListener("submit", function (event)
    {
        event.preventDefault();
        var url = linkUrl.value.trim();
        if (!url)
            return;
        install(url, form.querySelector("button"));
    });

    function boot()
    {
        load();
    }

    if (window.Asc && Asc.plugin)
    {
        window.Asc.plugin.init = function () { boot(); };
        window.Asc.plugin.button = function ()
        {
            this.executeCommand("close", "");
        };
    }
    else
    {
        boot();
    }
})();
