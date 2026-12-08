(function (window, undefined)
{
    var STORAGE_KEY = "r7-macros-window-payload";
    var RESULT_KEY = "r7-macros-window-result";
    var macroIndex = -1;
    var macroName = "";
    var fullContent = null;
    var pendingValue = "";
    var codeEl = null;
    var titleEl = null;
    var editorEl = null;
    var monacoEditor = null;

    function getIndexFromUrl()
    {
        try
        {
            var match = /[?&]i=(-?\d+)/.exec(window.location.search || "");
            if (match)
                return parseInt(match[1], 10);
        }
        catch (e) {}
        return -1;
    }

    function readPayload()
    {
        try
        {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw)
                return null;
            return JSON.parse(raw);
        }
        catch (e)
        {
            return null;
        }
    }

    function getCurrentValue()
    {
        if (monacoEditor)
            return monacoEditor.getValue();
        if (codeEl)
            return codeEl.value;
        return pendingValue || "";
    }

    function setMacro(data)
    {
        data = data || {};
        if (typeof data.index === "number")
            macroIndex = data.index;
        macroName = data.name || macroName || "";
        if (titleEl)
            titleEl.textContent = macroName || ("Macro " + (macroIndex + 1));
        if (data.value != null)
            pendingValue = String(data.value);
        if (monacoEditor)
            monacoEditor.setValue(pendingValue);
        else if (codeEl)
            codeEl.value = pendingValue;
    }

    function applyFromContent(content, index)
    {
        fullContent = content;
        if (!content || !content.macrosArray || index < 0 || !content.macrosArray[index])
            return;
        var macros = content.macrosArray[index];
        setMacro({
            index: index,
            name: macros.name || "",
            value: macros.value || ""
        });
    }

    function loadMacrosFromDocument()
    {
        var cached = readPayload();
        if (cached)
            setMacro(cached);
        else if (macroIndex < 0)
            macroIndex = getIndexFromUrl();
    }

    function saveAndClose()
    {
        var value = getCurrentValue();
        var payload = { index: macroIndex, name: macroName, value: value };
        try { localStorage.setItem(RESULT_KEY, JSON.stringify(payload)); } catch (e) {}
        if (window.Asc && Asc.plugin && Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onMacrosWindowSaved", payload);
    }

    function cancelAndClose()
    {
        try { localStorage.removeItem(RESULT_KEY); } catch (e) {}
        if (window.Asc && Asc.plugin && Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onMacrosWindowCancel");
    }

    function applyTheme(theme)
    {
        var isDark = theme && theme.type === "dark";
        document.body.style.background = isDark ? "#1e1e1e" : "#ffffff";
        if (titleEl)
        {
            titleEl.style.background = isDark ? "#252526" : "#f7f7f7";
            titleEl.style.color = isDark ? "#cccccc" : "#444444";
            titleEl.style.borderBottomColor = isDark ? "#3c3c3c" : "#cbcbcb";
        }
        if (codeEl)
        {
            codeEl.style.background = isDark ? "#1e1e1e" : "#ffffff";
            codeEl.style.color = isDark ? "#d4d4d4" : "#222222";
        }
        if (monacoEditor && window.monaco)
            monaco.editor.setTheme(isDark ? "r7-dark" : "r7-light");
    }

    function resolveAbsoluteUrl(relativePath)
    {
        var a = document.createElement("a");
        a.href = relativePath;
        return a.href;
    }

    function setupMonacoEnvironment()
    {
        var monacoBaseUrl = resolveAbsoluteUrl("vendor/monaco/");
        if (monacoBaseUrl.charAt(monacoBaseUrl.length - 1) !== "/")
            monacoBaseUrl += "/";
        window.MonacoEnvironment = {
            getWorkerUrl: function ()
            {
                var code =
                    "self.MonacoEnvironment = { baseUrl: '" + monacoBaseUrl + "' };" +
                    "importScripts('" + monacoBaseUrl + "vs/base/worker/workerMain.js');";
                return URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
            }
        };
    }

    function loadApiHints()
    {
        try
        {
            var editorType = (window.Asc && Asc.plugin && Asc.plugin.info && Asc.plugin.info.editorType) || "cell";
            var xhr = new XMLHttpRequest();
            xhr.open("GET", "./libs/" + editorType + "/api.js", true);
            xhr.onreadystatechange = function ()
            {
                if (xhr.readyState == 4 && xhr.status >= 200 && xhr.status < 300 && window.monaco)
                {
                    monaco.languages.typescript.javascriptDefaults.addExtraLib(
                        xhr.responseText,
                        "ts:r7/window-api.js"
                    );
                }
            };
            xhr.send();
        }
        catch (e) {}
    }

    function switchToMonaco()
    {
        if (!monacoEditor || !codeEl || !editorEl)
            return;
        codeEl.style.display = "none";
        editorEl.style.display = "block";
        monacoEditor.layout();
        monacoEditor.focus();
    }

    function initMonaco()
    {
        if (!window.require)
            return;
        setupMonacoEnvironment();
        require.config({ paths: { vs: "vendor/monaco/vs" } });
        require(["vs/editor/editor.main"], function ()
        {
            monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
                noSemanticValidation: true,
                noSyntaxValidation: true
            });
            monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
                target: monaco.languages.typescript.ScriptTarget.ESNext,
                allowNonTsExtensions: true,
                allowJs: true,
                checkJs: false
            });
            monaco.editor.defineTheme("r7-light", {
                base: "vs", inherit: true, rules: [],
                colors: {
                    "editorSuggestWidget.selectedBackground": "#0e639c",
                    "editorSuggestWidget.selectedForeground": "#ffffff",
                    "list.activeSelectionBackground": "#0e639c",
                    "list.activeSelectionForeground": "#ffffff"
                }
            });
            monaco.editor.defineTheme("r7-dark", {
                base: "vs-dark", inherit: true, rules: [],
                colors: {
                    "editorSuggestWidget.selectedBackground": "#094771",
                    "editorSuggestWidget.selectedForeground": "#ffffff",
                    "list.activeSelectionBackground": "#094771",
                    "list.activeSelectionForeground": "#ffffff"
                }
            });
            monacoEditor = monaco.editor.create(editorEl, {
                value: pendingValue || (codeEl ? codeEl.value : ""),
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
                fixedOverflowWidgets: true,
                bracketPairColorization: { enabled: true },
                stickyScroll: { enabled: true },
                mouseWheelZoom: true,
                quickSuggestions: true,
                suggestOnTriggerCharacters: true
            });
            window.monacoEditor = monacoEditor;
            loadApiHints();
            switchToMonaco();
        }, function () {});
    }

    function boot()
    {
        titleEl = document.getElementById("titlebar_name") || document.getElementById("titlebar");
        codeEl = document.getElementById("code");
        editorEl = document.getElementById("editor");
        setMacro(readPayload() || { index: getIndexFromUrl() });
        loadMacrosFromDocument();
        initMonaco();
        if (!(window.Asc && Asc.plugin))
            return;
        if (Asc.plugin.attachEvent)
        {
            Asc.plugin.attachEvent("onLoadMacro", setMacro);
            Asc.plugin.attachEvent("onSaveAndClose", saveAndClose);
            Asc.plugin.attachEvent("onThemeChanged", applyTheme);
        }
        if (Asc.plugin.sendToPlugin)
            Asc.plugin.sendToPlugin("onMacrosWindowReady");
    }

    window.Asc.plugin.init = function () { boot(); };
    window.Asc.plugin.button = function (id)
    {
        if (id == 0)
            saveAndClose();
        else
            cancelAndClose();
    };
    window.Asc.plugin.onThemeChanged = function (theme)
    {
        if (Asc.plugin.onThemeChangedBase)
            Asc.plugin.onThemeChangedBase(theme);
        applyTheme(theme);
    };
})(window, undefined);
