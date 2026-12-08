(function (window, undefined)
{
    var RESULT_KEY = "r7-macros-package-import";

    function tr(key)
    {
        try
        {
            if (window.Asc && Asc.plugin && Asc.plugin.tr)
                return Asc.plugin.tr(key);
        }
        catch (e) {}
        return key;
    }

    function showError(message)
    {
        var el = document.getElementById("error");
        var st = document.getElementById("status");
        if (st) st.style.display = "none";
        if (!el) return;
        el.textContent = message || "";
        el.style.display = message ? "block" : "none";
    }

    function showStatus(message)
    {
        var el = document.getElementById("status");
        var err = document.getElementById("error");
        if (err) err.style.display = "none";
        if (!el) return;
        el.textContent = message || "";
        el.style.display = message ? "block" : "none";
    }

    function applyTheme(theme)
    {
        var isDark = theme && theme.type === "dark";
        document.body.style.background = isDark ? "#252526" : "#ffffff";
        document.body.style.color = isDark ? "#cccccc" : "#333333";
        var desc = document.getElementById("desc");
        if (desc) desc.style.color = isDark ? "#999999" : "#666666";
    }

    function translateUi()
    {
        document.getElementById("title").textContent = tr("Macros package");
        document.getElementById("desc").textContent = tr("Export or import all macros as a .r7m archive.");
        document.getElementById("package_export").textContent = tr("Export .r7m");
        document.getElementById("package_import_title").textContent = tr("Import");
        document.getElementById("package_import_label").textContent = tr("Import .r7m");
        document.getElementById("package_mode_merge_label").textContent = tr("Add to existing");
        document.getElementById("package_mode_replace_label").textContent = tr("Replace all");
    }

    function getImportMode()
    {
        var replace = document.getElementById("package_mode_replace");
        return (replace && replace.checked) ? "replace" : "merge";
    }

    function sendImportToParent(macros)
    {
        var payload = { mode: getImportMode(), macros: macros || [] };
        try { localStorage.setItem(RESULT_KEY, JSON.stringify(payload)); } catch (e) {}
        if (window.Asc && Asc.plugin && Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onPackageImported", payload);
        showStatus(tr("Package imported"));
    }

    function exportPackage()
    {
        showError("");
        showStatus("...");
        if (!(window.Asc && Asc.plugin && Asc.plugin.sendToPlugin))
        {
            showError(tr("Package export failed"));
            return;
        }
        Asc.plugin.sendToPlugin("onPackageExportRequest");
    }

    function importR7m(file)
    {
        showError("");
        if (!file || !window.R7MacrosPackage)
        {
            showError(tr("Package import failed"));
            return;
        }
        showStatus("...");
        var reader = new FileReader();
        reader.onload = function (e)
        {
            try
            {
                var imported = R7MacrosPackage.unpack(e.target.result);
                if (!imported || !imported.length)
                    throw new Error("empty");
                sendImportToParent(imported);
            }
            catch (err)
            {
                showError(tr("Package import failed"));
            }
        };
        reader.onerror = function () { showError(tr("Package import failed")); };
        reader.readAsArrayBuffer(file);
    }

    function bindUi()
    {
        document.getElementById("package_export").onclick = exportPackage;
        document.getElementById("import_r7m_file").onchange = function ()
        {
            var file = this.files && this.files[0];
            this.value = "";
            if (file)
                importR7m(file);
        };
    }

    window.Asc.plugin.init = function ()
    {
        translateUi();
        bindUi();
        if (Asc.plugin.attachEvent)
        {
            Asc.plugin.attachEvent("onThemeChanged", applyTheme);
            Asc.plugin.attachEvent("onPackageExported", function ()
            {
                showStatus(tr("Package exported"));
            });
            Asc.plugin.attachEvent("onPackageExportFailed", function ()
            {
                showError(tr("Package export failed"));
            });
        }
        if (Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onPackageWindowReady");
    };

    window.Asc.plugin.button = function ()
    {
        if (Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onPackageCancel");
    };

    window.Asc.plugin.onThemeChanged = function (theme)
    {
        if (Asc.plugin.onThemeChangedBase)
            Asc.plugin.onThemeChangedBase(theme);
        applyTheme(theme);
    };

    window.Asc.plugin.onTranslate = translateUi;
})(window, undefined);
