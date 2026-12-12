(function ()
{
    var source = "site";
    var busy = false;
    var installed = {};
    var status = document.getElementById("status");
    var list = document.getElementById("list");
    var siteButton = document.getElementById("source_site");
    var gitButton = document.getElementById("source_git");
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
        if (name.indexOf("functions") === 0)
            return !!installed["Функции 2.0"] || !!installed["Functions 2.0"];
        if (name.indexOf("launcher") === 0)
            return !!installed["Каталог"] || !!installed["Catalog"];
        return false;
    }

    function slugOf(name)
    {
        var value = String(name || "");
        if (value.indexOf("macros-ai") === 0)
            return "macros-ai";
        if (value.indexOf("macros-2.0") === 0)
            return "macros-2.0";
        if (value.indexOf("functions") === 0)
            return "functions";
        if (value.indexOf("launcher") === 0)
            return "launcher";
        return "";
    }

    function titleOf(name)
    {
        var slug = slugOf(name);
        if (slug === "macros-ai")
            return "Макросы AI";
        if (slug === "macros-2.0")
            return "Макросы 2.0";
        if (slug === "functions")
            return "Функции 2.0";
        if (slug === "launcher")
            return "Каталог";
        return name;
    }

    function iconOf(slug)
    {
        if (!slug)
            return "";
        return apiRoot() + "/icons/" + slug + ".svg";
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
            var slug = item.slug || slugOf(item.name);
            var iconSrc = iconOf(slug);
            if (iconSrc)
            {
                var icon = document.createElement("img");
                icon.className = "mark";
                icon.alt = "";
                icon.width = 40;
                icon.height = 40;
                icon.src = iconSrc;
                card.appendChild(icon);
            }
            var text = document.createElement("div");
            text.className = "text";
            var name = document.createElement("div");
            name.className = "name";
            var title = document.createElement("strong");
            title.textContent = item.title || titleOf(item.name);
            name.appendChild(title);
            if (item.version)
            {
                var version = document.createElement("span");
                version.className = "ver";
                version.textContent = item.version;
                name.appendChild(version);
            }
            var detail = document.createElement("span");
            detail.textContent = item.detail || "";
            text.appendChild(name);
            text.appendChild(detail);
            var side = document.createElement("div");
            side.className = "side";
            var button = document.createElement("button");
            button.type = "button";
            button.className = "install";
            var present = knownInstalled(item.title || item.name);
            button.textContent = present ? "Обновить" : "Установить";
            button.addEventListener("click", function ()
            {
                install(item.url, button);
            });
            side.appendChild(button);
            if (present)
            {
                var badge = document.createElement("span");
                badge.className = "badge";
                badge.textContent = "установлено";
                side.appendChild(badge);
            }
            card.appendChild(text);
            card.appendChild(side);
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
                    name: item.slug || item.name,
                    title: item.name || item.slug,
                    slug: item.slug || "",
                    version: item.version || "",
                    detail: item.summary || "",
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
                var slug = slugOf(name);
                var version = slug && name.indexOf(slug + "-") === 0 ? name.slice(slug.length + 1) : "";
                return {
                    name: name,
                    title: titleOf(name),
                    slug: slug,
                    version: version,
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
