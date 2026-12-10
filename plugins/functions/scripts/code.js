(function ()
{
    var TEMPLATE = "return function myFunction(first, second) {\n\n\treturn first + second;\n}";
    var data = { userFunctionsArray: [], current: -1 };
    var editor = null;
    var libraryWindow = null;
    var libraryImportHandled = false;
    var applying = false;
    var renameOpen = false;
    var query = "";

    function createGuid()
    {
        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (ch)
        {
            var rnd = Math.random() * 16 | 0;
            var value = ch === "x" ? rnd : (rnd & 0x3 | 0x8);
            return value.toString(16);
        });
    }

    function replaceSymbols(text)
    {
        return String(text || "").replace(/[^a-zA-Zа-яА-ЯёЁ0-9_]/g, "");
    }

    function showError(text)
    {
        var banner = document.getElementById("run_error_banner");
        document.getElementById("run_error_text").textContent = text || "";
        banner.style.display = text ? "flex" : "none";
        if (editor)
            editor.layout();
    }

    function resolveAbsoluteUrl(relativePath)
    {
        var link = document.createElement("a");
        link.href = relativePath;
        return link.href;
    }

    function setupMonaco(callback)
    {
        var base = resolveAbsoluteUrl("vendor/monaco/");
        if (base.charAt(base.length - 1) !== "/")
            base += "/";
        window.MonacoEnvironment = {
            getWorkerUrl: function ()
            {
                var code = "self.MonacoEnvironment = { baseUrl: '" + base + "' };" +
                    "importScripts('" + base + "vs/base/worker/workerMain.js');";
                return URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
            }
        };
        require.config({ paths: { vs: "vendor/monaco/vs" } });
        require(["vs/editor/editor.main"], function ()
        {
            monaco.editor.defineTheme("r7-light", {
                base: "vs",
                inherit: true,
                rules: [],
                colors: {
                    "editorSuggestWidget.selectedBackground": "#0e639c",
                    "editorSuggestWidget.selectedForeground": "#ffffff"
                }
            });
            editor = monaco.editor.create(document.getElementById("editor"), {
                value: "",
                language: "javascript",
                theme: "r7-light",
                automaticLayout: true,
                wordWrap: "on",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 13,
                tabSize: 4,
                insertSpaces: true,
                folding: true,
                fixedOverflowWidgets: true
            });
            editor.onDidChangeModelContent(function ()
            {
                if (applying || data.current < 0)
                    return;
                data.userFunctionsArray[data.current].value = editor.getValue();
            });
            callback();
        });
    }

    function setEditorValue(value, readOnly)
    {
        if (!editor)
            return;
        applying = true;
        editor.setValue(value || "");
        editor.updateOptions({ readOnly: !!readOnly });
        applying = false;
        editor.setPosition({ lineNumber: 1, column: 1 });
    }

    function visibleItems()
    {
        var needle = query.trim().toLowerCase();
        return data.userFunctionsArray.map(function (item, index)
        {
            return { item: item, index: index };
        }).filter(function (row)
        {
            return !needle || String(row.item.name || "").toLowerCase().indexOf(needle) >= 0;
        });
    }

    function select(index)
    {
        data.current = index;
        renderList();
        if (index < 0)
        {
            setEditorValue("", true);
            return;
        }
        setEditorValue(data.userFunctionsArray[index].value, false);
        editor.focus();
    }

    function renderList()
    {
        var host = document.getElementById("menu_scroll");
        host.innerHTML = "";
        visibleItems().forEach(function (row)
        {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "fn" + (row.index === data.current ? " on" : "");
            button.textContent = row.item.name;
            button.addEventListener("click", function () { select(row.index); });
            host.appendChild(button);
        });
    }

    function nextName()
    {
        var max = 0;
        data.userFunctionsArray.forEach(function (item)
        {
            if (String(item.name || "").indexOf("FN_") !== 0)
                return;
            var index = parseInt(item.name.slice(3), 10);
            if (!isNaN(index) && index > max)
                max = index;
        });
        return "FN_" + (max + 1);
    }

    function addFunction()
    {
        data.userFunctionsArray.push({
            name: nextName(),
            value: TEMPLATE,
            guid: createGuid()
        });
        select(data.userFunctionsArray.length - 1);
    }

    function startAction()
    {
        window.Asc.plugin.executeMethod("StartAction", ["Block", 18]);
    }

    function endAction()
    {
        window.Asc.plugin.executeMethod("EndAction", ["Block", 18]);
    }

    function checkExecuteTime(userCode, timeout)
    {
        return new Promise(function (resolve)
        {
            var iframe = document.createElement("iframe");
            iframe.sandbox = "allow-scripts";
            iframe.style.display = "none";
            document.body.appendChild(iframe);
            var timer = setTimeout(function ()
            {
                destroy();
                resolve(null);
            }, timeout || 5000);
            function destroy()
            {
                iframe.remove();
                window.removeEventListener("message", handleMessage);
            }
            function handleMessage(event)
            {
                if (event.source !== iframe.contentWindow)
                    return;
                clearTimeout(timer);
                destroy();
                resolve(event.data);
            }
            window.addEventListener("message", handleMessage);
            iframe.srcdoc = "<script>" +
                "const workerCode = `" +
                "const originalSetTimeout = setTimeout;" +
                "self.setTimeout = undefined; self.setInterval = undefined;" +
                "self.clearTimeout = undefined; self.clearInterval = undefined;" +
                "self.fetch = async () => {}; self.WebSocket = function () {};" +
                "self.XMLHttpRequest = undefined; self.importScripts = undefined;" +
                "self.onmessage = async (e) => {" +
                " let fn; try {" +
                "  fn = new Function(e.data)();" +
                "  if (typeof fn !== 'function') throw new Error('User code must return a function');" +
                "  await Promise.resolve(fn());" +
                "  originalSetTimeout(() => self.postMessage({ userFunction: String(fn) }), 100);" +
                " } catch (err) { self.postMessage({ userFunction: String(fn) }); }" +
                "};`;" +
                "const blob = new Blob([workerCode], { type: 'application/javascript' });" +
                "const blobUrl = URL.createObjectURL(blob);" +
                "const worker = new Worker(blobUrl);" +
                "worker.onmessage = (e) => { URL.revokeObjectURL(blobUrl); parent.postMessage(e.data.userFunction, '*'); };" +
                "worker.postMessage(" + JSON.stringify(userCode) + ");" +
                "<\/script>";
        });
    }

    function findSlow()
    {
        var chain = Promise.resolve(null);
        data.userFunctionsArray.forEach(function (item)
        {
            chain = chain.then(function (found)
            {
                if (found)
                    return found;
                return checkExecuteTime(item.value).then(function (ready)
                {
                    return ready ? null : item;
                });
            });
        });
        return chain;
    }

    function save(closeAfter)
    {
        if (!data.userFunctionsArray.length)
        {
            window.Asc.plugin.executeMethod("SetUserFunctionsRawData", [JSON.stringify(data)], function ()
            {
                window.Asc.plugin.executeMethod("ReloadFormulasList");
                if (closeAfter)
                    window.Asc.plugin.executeCommand("close", "");
            });
            return;
        }
        startAction();
        findSlow().then(function (problem)
        {
            endAction();
            if (problem)
            {
                showError("Функция " + problem.name + " выполняется дольше 5 секунд.");
                return;
            }
            showError("");
            window.Asc.plugin.executeMethod("SetUserFunctionsRawData", [JSON.stringify(data)], function ()
            {
                window.Asc.plugin.executeMethod("ReloadFormulasList");
                if (closeAfter)
                    window.Asc.plugin.executeCommand("close", "");
            });
        });
    }

    function openRename()
    {
        if (data.current < 0)
            return;
        var name = data.userFunctionsArray[data.current].name || "";
        var suffix = name.indexOf("FN_") === 0 ? name.slice(3) : name;
        var input = document.getElementById("rename_text");
        input.value = suffix;
        input.classList.remove("bad");
        document.getElementById("rename_mask").style.display = "block";
        document.getElementById("rename_dialog").style.display = "block";
        input.focus();
        input.select();
        renameOpen = true;
    }

    function closeRename(apply)
    {
        var input = document.getElementById("rename_text");
        var value = replaceSymbols(input.value);
        if (apply && !value)
        {
            input.classList.add("bad");
            return;
        }
        if (apply && data.current >= 0)
        {
            data.userFunctionsArray[data.current].name = "FN_" + value;
            renderList();
        }
        document.getElementById("rename_mask").style.display = "none";
        document.getElementById("rename_dialog").style.display = "none";
        renameOpen = false;
    }

    function exportLibrary()
    {
        var payload = data.userFunctionsArray.map(function (item)
        {
            var copy = {};
            for (var key in item)
                copy[key] = item[key];
            copy.name = item.rawName || item.name;
            return copy;
        });
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "udf_library.json";
        document.body.appendChild(link);
        link.click();
        setTimeout(function ()
        {
            link.remove();
            URL.revokeObjectURL(url);
        }, 100);
    }

    function applyImported(payload)
    {
        if (!payload || !Array.isArray(payload.items))
        {
            showError("Файл не похож на библиотеку функций.");
            return;
        }
        var withFile = !!payload.prefix;
        var base = replaceSymbols(String(payload.fileName || "").replace(/\.json$/i, "")) || "lib";
        payload.items.forEach(function (item)
        {
            if (!item || data.userFunctionsArray.some(function (own) { return own.guid && own.guid === item.guid; }))
                return;
            var name = replaceSymbols(item.name);
            data.userFunctionsArray.push({
                name: withFile ? name + "_" + base : name,
                rawName: item.name,
                value: item.value || "",
                guid: item.guid || createGuid()
            });
        });
        if (data.current < 0 && data.userFunctionsArray.length)
            data.current = 0;
        renderList();
        if (data.current >= 0)
            setEditorValue(data.userFunctionsArray[data.current].value, false);
        showError("");
        try { localStorage.removeItem("r7-fn-library-import"); }
        catch (e) {}
    }

    function readLibraryImport()
    {
        try
        {
            var raw = localStorage.getItem("r7-fn-library-import");
            return raw ? JSON.parse(raw) : null;
        }
        catch (e) { return null; }
    }

    function closeLibraryWindow()
    {
        if (libraryWindow && libraryWindow.id != null)
        {
            try { window.Asc.plugin.executeMethod("CloseWindow", [libraryWindow.id]); }
            catch (e) {}
        }
        libraryWindow = null;
    }

    function notifyLibrary(name)
    {
        if (!libraryWindow)
            return;
        try { libraryWindow.command(name); }
        catch (e) {}
    }

    function openLibraryWindow()
    {
        if (!window.Asc || !window.Asc.PluginWindow)
        {
            showError("Отдельное окно недоступно.");
            return;
        }
        if (libraryWindow)
            return;
        libraryImportHandled = false;
        try { localStorage.removeItem("r7-fn-library-import"); }
        catch (e) {}
        var page = window.location.href.split("?")[0].split("#")[0];
        var dir = page.substring(0, page.lastIndexOf("/") + 1);
        libraryWindow = new window.Asc.PluginWindow();
        libraryWindow.attachEvent("onLibraryImported", function (payload)
        {
            libraryImportHandled = true;
            applyImported(payload || readLibraryImport());
        });
        libraryWindow.attachEvent("onLibraryExport", function ()
        {
            try
            {
                exportLibrary();
                notifyLibrary("onLibraryExported");
            }
            catch (e)
            {
                notifyLibrary("onLibraryExportFailed");
            }
        });
        libraryWindow.attachEvent("onLibraryCancel", closeLibraryWindow);
        libraryWindow.show({
            url: dir + "library.html",
            description: "Библиотека функций",
            isVisual: true,
            isModal: true,
            isInsideMode: false,
            EditorsSupport: ["cell"],
            size: [440, 420],
            buttons: [{ text: "Закрыть", primary: false }]
        });
        var poll = setInterval(function ()
        {
            if (!libraryWindow || libraryImportHandled)
            {
                clearInterval(poll);
                return;
            }
            var stored = readLibraryImport();
            if (stored)
            {
                libraryImportHandled = true;
                clearInterval(poll);
                applyImported(stored);
            }
        }, 300);
    }

    function bind()
    {
        document.getElementById("button_new").onclick = addFunction;
        document.getElementById("button_delete").onclick = function ()
        {
            if (data.current < 0)
                return;
            data.userFunctionsArray.splice(data.current, 1);
            if (data.current >= data.userFunctionsArray.length)
                data.current = data.userFunctionsArray.length - 1;
            renderList();
            if (data.current < 0)
                setEditorValue("", true);
            else
                setEditorValue(data.userFunctionsArray[data.current].value, false);
        };
        document.getElementById("button_rename").onclick = openRename;
        document.getElementById("rename_ok").onclick = function () { closeRename(true); };
        document.getElementById("rename_cancel").onclick = function () { closeRename(false); };
        document.getElementById("rename_mask").onclick = function () { closeRename(false); };
        document.getElementById("button_save").onclick = function () { save(false); };
        document.getElementById("button_library").onclick = openLibraryWindow;
        document.getElementById("button_run").onclick = function ()
        {
            if (data.current < 0)
                return;
            var current = data.userFunctionsArray[data.current];
            startAction();
            checkExecuteTime(current.value).then(function (ready)
            {
                endAction();
                if (!ready)
                {
                    showError("Функция " + current.name + " выполняется дольше 5 секунд.");
                    return;
                }
                showError("");
                window.Asc.plugin.executeCommand("command", ready);
            });
        };
        document.getElementById("button_undo").onclick = function ()
        {
            if (editor)
                editor.trigger("keyboard", "undo", null);
        };
        document.getElementById("button_redo").onclick = function ()
        {
            if (editor)
                editor.trigger("keyboard", "redo", null);
        };
        document.getElementById("menu_toggle").onclick = function ()
        {
            document.body.classList.toggle("menu-collapsed");
            if (editor)
                editor.layout();
        };
        document.getElementById("fn_search").oninput = function ()
        {
            query = this.value;
            renderList();
        };
        document.getElementById("run_error_close").onclick = function () { showError(""); };
        document.addEventListener("keydown", function (event)
        {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s")
            {
                event.preventDefault();
                if (!renameOpen)
                    save(false);
            }
            if (!renameOpen)
                return;
            if (event.key === "Escape")
                closeRename(false);
            if (event.key === "Enter")
                closeRename(true);
        });
    }

    function bootEditor()
    {
        bind();
        window.Asc.plugin.resizeWindow(undefined, undefined, 400, 300, 0, 0);
        window.Asc.plugin.executeMethod("GetUserFunctionsRawData", [JSON.stringify(data)], function (raw)
        {
            try
            {
                var parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.userFunctionsArray))
                    data = parsed;
            }
            catch (e) {}
            data.userFunctionsArray.forEach(function (item)
            {
                if (!item.guid)
                    item.guid = createGuid();
            });
            if (!data.userFunctionsArray.length)
                addFunction();
            else
            {
                if (data.current < 0 || data.current >= data.userFunctionsArray.length)
                    data.current = 0;
                renderList();
                setEditorValue(data.userFunctionsArray[data.current].value, false);
            }
        });
    }

    window.Asc.plugin.init = function ()
    {
        setupMonaco(bootEditor);
    };

    window.Asc.plugin.button = function (id, windowId)
    {
        if (libraryWindow && windowId === libraryWindow.id)
        {
            closeLibraryWindow();
            return;
        }
        if (id)
        {
            this.executeCommand("close", "");
            return;
        }
        save(true);
    };

    window.Asc.plugin.onThemeChanged = function (theme)
    {
        if (this.onThemeChangedBase)
            this.onThemeChangedBase(theme);
        if (editor && window.monaco)
            monaco.editor.setTheme(theme && theme.type === "dark" ? "vs-dark" : "r7-light");
    };
})();
