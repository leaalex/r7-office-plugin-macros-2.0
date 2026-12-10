(function ()
{
    var PREFIX_KEY = "r7-fn-prefix-file";
    var RESULT_KEY = "r7-fn-library-import";

    function showError(message)
    {
        var el = document.getElementById("error");
        var status = document.getElementById("status");
        if (status)
            status.style.display = "none";
        el.textContent = message || "";
        el.style.display = message ? "block" : "none";
    }

    function showStatus(message)
    {
        var el = document.getElementById("status");
        var error = document.getElementById("error");
        if (error)
            error.style.display = "none";
        el.textContent = message || "";
        el.style.display = message ? "block" : "none";
    }

    function prefixOn()
    {
        return document.getElementById("prefix_file").checked;
    }

    function rememberPrefix()
    {
        try { localStorage.setItem(PREFIX_KEY, prefixOn() ? "1" : "0"); }
        catch (e) {}
    }

    function send(name, payload)
    {
        if (window.Asc && Asc.plugin && Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin(name, payload);
    }

    function exportLibrary()
    {
        showError("");
        showStatus("Готовлю файл…");
        send("onLibraryExport");
    }

    function importFile(file)
    {
        showError("");
        if (!file)
            return;
        var reader = new FileReader();
        reader.onload = function ()
        {
            var items;
            try { items = JSON.parse(reader.result); }
            catch (e)
            {
                showError("Файл не похож на библиотеку функций.");
                return;
            }
            if (!Array.isArray(items))
            {
                showError("Файл не похож на библиотеку функций.");
                return;
            }
            rememberPrefix();
            var payload = {
                fileName: file.name,
                prefix: prefixOn(),
                items: items
            };
            try { localStorage.setItem(RESULT_KEY, JSON.stringify(payload)); }
            catch (e) {}
            send("onLibraryImported", payload);
            showStatus("Функции добавлены.");
        };
        reader.onerror = function () { showError("Не удалось прочитать файл."); };
        reader.readAsText(file);
    }

    window.Asc.plugin.init = function ()
    {
        var box = document.getElementById("prefix_file");
        try { box.checked = localStorage.getItem(PREFIX_KEY) === "1"; }
        catch (e) {}
        box.onchange = rememberPrefix;
        document.getElementById("library_export").onclick = exportLibrary;
        document.getElementById("library_file").onchange = function ()
        {
            var file = this.files && this.files[0];
            this.value = "";
            if (file)
                importFile(file);
        };
        if (Asc.plugin.attachEvent)
        {
            Asc.plugin.attachEvent("onLibraryExported", function () { showStatus("Файл сохранён."); });
            Asc.plugin.attachEvent("onLibraryExportFailed", function () { showError("Не удалось выгрузить функции."); });
        }
    };

    window.Asc.plugin.button = function ()
    {
        send("onLibraryCancel");
    };
})();
