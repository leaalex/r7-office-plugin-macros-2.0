window.initCounter = 0;
window.isModeSafe = false;
var editor = null;
var monacoEditor = null;
var monacoReadyResolve = null;
var monacoReady = new Promise(function (resolve) {
    monacoReadyResolve = resolve;
});

function on_init_server(type)
{
    if (type === (window.initCounter & type))
        return;
    window.initCounter |= type;
    if (window.initCounter === 3)
    {
        load_library("r7", "./libs/" + Asc.plugin.info.editorType + "/api.js");
    }
}

function load_library(name, url)
{
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.onreadystatechange = function()
    {
        if (xhr.readyState == 4)
        {
            monaco.languages.typescript.javascriptDefaults.addExtraLib(
                xhr.responseText,
                "ts:r7/" + name + "-api.js"
            );
        }
    };
    xhr.send();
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

function createEditorAdapter(mEditor)
{
    return {
        getValue: function ()
        {
            return mEditor.getValue();
        },
        setValue: function (value)
        {
            var next = value == null ? "" : String(value);
            if (mEditor.getValue() === next)
                return;
            mEditor.setValue(next);
        },
        setReadOnly: function (readOnly)
        {
            mEditor.updateOptions({ readOnly: !!readOnly });
        },
        focus: function ()
        {
            mEditor.focus();
        },
        clearSelection: function ()
        {
            mEditor.setPosition({ lineNumber: 1, column: 1 });
            mEditor.setSelection({
                startLineNumber: 1,
                startColumn: 1,
                endLineNumber: 1,
                endColumn: 1
            });
        },
        onChange: function (callback)
        {
            return mEditor.onDidChangeModelContent(callback);
        },
        setThemeDark: function (isDark)
        {
            monaco.editor.setTheme(isDark ? "r7-dark" : "r7-light");
        },
        layout: function ()
        {
            mEditor.layout();
        },
        undo: function ()
        {
            mEditor.trigger("keyboard", "undo", null);
        },
        redo: function ()
        {
            mEditor.trigger("keyboard", "redo", null);
        },
        getMonaco: function ()
        {
            return mEditor;
        }
    };
}

function initMonacoEditor(callback)
{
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
        monaco.languages.typescript.javascriptDefaults.setEagerModelSync(true);

        // Контраст выбранной строки IntelliSense (иначе синий текст на синем фоне)
        monaco.editor.defineTheme("r7-light", {
            base: "vs",
            inherit: true,
            rules: [],
            colors: {
                "editorSuggestWidget.selectedBackground": "#0e639c",
                "editorSuggestWidget.selectedForeground": "#ffffff",
                "editorSuggestWidget.focusHighlightForeground": "#ffffff",
                "editorSuggestWidget.highlightForeground": "#0066bf",
                "list.activeSelectionBackground": "#0e639c",
                "list.activeSelectionForeground": "#ffffff",
                "list.focusBackground": "#0e639c",
                "list.focusForeground": "#ffffff",
                "list.hoverBackground": "#e8e8e8"
            }
        });
        monaco.editor.defineTheme("r7-dark", {
            base: "vs-dark",
            inherit: true,
            rules: [],
            colors: {
                "editorSuggestWidget.selectedBackground": "#094771",
                "editorSuggestWidget.selectedForeground": "#ffffff",
                "editorSuggestWidget.focusHighlightForeground": "#ffffff",
                "list.activeSelectionBackground": "#094771",
                "list.activeSelectionForeground": "#ffffff",
                "list.focusBackground": "#094771",
                "list.focusForeground": "#ffffff"
            }
        });

        monacoEditor = monaco.editor.create(document.getElementById("editor"), {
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
            renderLineHighlight: "line",
            folding: true,
            suggestOnTriggerCharacters: true,
            quickSuggestions: true,
            parameterHints: { enabled: true },
            fixedOverflowWidgets: true,
            overviewRulerLanes: 0,
            bracketPairColorization: { enabled: true },
            stickyScroll: { enabled: true },
            mouseWheelZoom: true,
            tabCompletion: "on",
            pasteAs: { enabled: false }
        });

        try
        {
            monaco.editor.addKeybindingRules([
                { keybinding: monaco.KeyCode.F2, command: null }
            ]);
        }
        catch (e) {}

        editor = createEditorAdapter(monacoEditor);
        registerMacrosSnippets();
        registerEditorHotkeys(monacoEditor);
        on_init_server(1);
        if (window.__macrosEditorOnChange && !window.__macrosEditorChangeBound) {
            editor.onChange(window.__macrosEditorOnChange);
            window.__macrosEditorChangeBound = true;
        }
        if (monacoReadyResolve)
            monacoReadyResolve();
        if (callback)
            callback();
    });
}

var isPanelMode = window.__macrosPanelMode === true
    || /(?:\?|&)mode=panel(?:&|$)/.test(window.location.search || "")
    || /(?:^|\/)panel\.html$/i.test(window.location.pathname || "");
if (isPanelMode)
{
    document.documentElement.classList.add("list-mode");
    if (document.body)
        document.body.classList.add("list-mode");
    editor = {
        getValue: function () { return ""; },
        setValue: function () {},
        setReadOnly: function () {},
        focus: function () {},
        clearSelection: function () {},
        onChange: function () {},
        setThemeDark: function () {},
        layout: function () {},
        undo: function () {},
        redo: function () {},
        getMonaco: function () { return null; }
    };
    if (monacoReadyResolve)
        monacoReadyResolve();
}
else
{
    initMonacoEditor();
}

function registerMacrosSnippets()
{
    if (!window.MacrosSnippets || !window.monaco)
        return;

    monaco.languages.registerCompletionItemProvider("javascript", {
        provideCompletionItems: function (model, position)
        {
            var editorType = MacrosSnippets.getEditorType();
            var templates = MacrosSnippets.getTemplates(editorType);
            if (window.MacrosOnline)
                templates = templates.concat(MacrosOnline.forEditor(editorType));
            var word = model.getWordUntilPosition(position);
            var range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn
            };
            var suggestions = templates.map(function (tpl)
            {
                var item = {
                    label: tpl.prefix,
                    kind: monaco.languages.CompletionItemKind.Snippet,
                    insertText: tpl.code,
                    detail: tpl.online
                        ? "С сервера"
                        : ((window.Asc && Asc.plugin && Asc.plugin.tr)
                            ? Asc.plugin.tr(tpl.labelKey)
                            : tpl.labelKey),
                    documentation: tpl.online ? "Онлайн-макрос" : "R7 macro snippet",
                    range: range
                };
                if (!tpl.online)
                    item.insertTextRules = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;
                return item;
            });
            return { suggestions: suggestions };
        }
    });
}

function registerEditorHotkeys(mEditor)
{
    if (!mEditor || !window.monaco)
        return;

    mEditor.addAction({
        id: "r7-macros-run",
        label: "Run macro",
        keybindings: [
            monaco.KeyCode.F5,
            monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter
        ],
        run: function ()
        {
            if (window.__macrosRun)
                window.__macrosRun();
        }
    });
    mEditor.addAction({
        id: "r7-macros-rename",
        label: "Rename macro",
        keybindings: [monaco.KeyCode.F2],
        run: function ()
        {
            if (window.__macrosRename)
                window.__macrosRename();
        }
    });
    mEditor.addAction({
        id: "r7-macros-new",
        label: "New macro",
        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyN],
        run: function ()
        {
            if (window.__macrosNew)
                window.__macrosNew();
        }
    });
    mEditor.addAction({
        id: "r7-macros-format",
        label: "Format document",
        keybindings: [monaco.KeyMod.Alt | monaco.KeyMod.Shift | monaco.KeyCode.KeyF],
        run: function ()
        {
            if (window.__macrosFormat)
                window.__macrosFormat();
        }
    });
}

(function(window, undefined){

    var macrosWindow = null;
    var macrosWindowOpen = false;
    var packageWindow = null;
    var packageImportHandled = false;

    var Content = {

        macrosArray : [],
        
        current : -1
    };
    // подпись макросов отключена в веб-версии
    var isMacrosSigningDisabled = !window.AscDesktopEditor;
    var savedByGuid = {};

    function snapshotSavedMacros()
    {
        savedByGuid = {};
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            var macros = Content.macrosArray[i];
            if (!macros.guid)
                macros.guid = create_guid();
            savedByGuid[macros.guid] = {
                name: macros.name,
                value: macros.value,
                autostart: !!macros.autostart
            };
        }
        refreshDirtyMarks();
    }

    function isMacroDirty(macros)
    {
        if (!macros || !macros.guid || !savedByGuid[macros.guid])
            return true;
        var saved = savedByGuid[macros.guid];
        return saved.name !== macros.name
            || saved.value !== macros.value
            || !!saved.autostart !== !!macros.autostart;
    }

    function hasUnsavedMacros()
    {
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            if (isMacroDirty(Content.macrosArray[i]))
                return true;
        }
        return false;
    }

    function updateSaveButtonState()
    {
        var buttonSave = document.getElementById("button_save");
        if (buttonSave)
            buttonSave.disabled = !hasUnsavedMacros();
    }

    function saveMacros()
    {
        flushCurrentEditorValue();
        window.Asc.plugin.executeMethod("SetMacros", [JSON.stringify(Content)], function() {
            snapshotSavedMacros();
        });
    }

    var confirmCallback = null;
    function showConfirm(message, onOk)
    {
        confirmCallback = onOk || null;
        document.getElementById("confirm_message").textContent = message;
        document.getElementById("idConfirmMask").style.display = "block";
        document.getElementById("idConfirm").style.display = "block";
    }

    function hideConfirm(isOk)
    {
        document.getElementById("idConfirmMask").style.display = "none";
        document.getElementById("idConfirm").style.display = "none";
        var cb = confirmCallback;
        confirmCallback = null;
        if (isOk && cb)
            cb();
    }

    document.getElementById("confirm_ok").onclick = function() {
        hideConfirm(true);
    };
    document.getElementById("confirm_cancel").onclick = function() {
        hideConfirm(false);
    };

    function showRunError(message)
    {
        var banner = document.getElementById("run_error_banner");
        var text = document.getElementById("run_error_text");
        if (!banner || !text)
            return;
        text.textContent = String(message || "");
        banner.style.display = "flex";
        if (editor && editor.layout)
            editor.layout();
    }

    function hideRunError()
    {
        var banner = document.getElementById("run_error_banner");
        if (!banner)
            return;
        banner.style.display = "none";
        if (editor && editor.layout)
            editor.layout();
    }

    document.getElementById("run_error_close").onclick = function() {
        hideRunError();
    };

    function checkMacroSyntax(code)
    {
        try
        {
            new Function(code);
            return null;
        }
        catch (e)
        {
            return (e && e.stack) ? e.stack : String(e);
        }
    }

    function runCurrentMacro()
    {
        if (Content.current == -1)
            return;

        hideRunError();
        var code = Content.macrosArray[Content.current].value || "";
        var syntaxError = checkMacroSyntax(code);
        if (syntaxError)
        {
            showRunError(syntaxError);
            return;
        }

        window.Asc.plugin.info.recalculate = true;
        window.Asc.plugin.info.macrosGuid = Content.macrosArray[Content.current].guid;
        window.Asc.plugin.info.macrosName = Content.macrosArray[Content.current].name;
        if (Content.macrosArray[Content.current] && Content.macrosArray[Content.current].signature) {
            window.Asc.plugin.info.signature = Content.macrosArray[Content.current].signature;
        }

        if (window.isModeSafe)
        {
            window.Asc.plugin.executeCommand("command", code);
            verifyMacros();
            return;
        }

        var wrapped = "(function(){ try { " + code
            + "\n return \"\"; } catch (e) { return \"\" + ((e && e.stack) ? e.stack : e); } })();";
        window.Asc.plugin.executeCommand("command", wrapped, function (result) {
            if (result && String(result).trim())
                showRunError(result);
        });
        verifyMacros();
    }

    function formatCurrentMacro()
    {
        if (!monacoEditor)
            return;
        var action = monacoEditor.getAction("editor.action.formatDocument");
        if (action)
        {
            Promise.resolve(action.run()).catch(function () {
                formatByRange();
            });
            return;
        }
        formatByRange();
    }

    function formatByRange()
    {
        if (!monacoEditor)
            return;
        var model = monacoEditor.getModel();
        if (!model)
            return;
        var fullRange = model.getFullModelRange();
        monacoEditor.setSelection(fullRange);
        var selAction = monacoEditor.getAction("editor.action.formatSelection");
        if (selAction)
            selAction.run();
    }

    function applyMacrosFilter()
    {
        var input = document.getElementById("macros_search");
        var query = (input && input.value ? input.value : "").toLowerCase().trim();
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            var item = document.getElementById("item" + i);
            if (!item)
                continue;
            var name = (Content.macrosArray[i].name || "").toLowerCase();
            item.style.display = (!query || name.indexOf(query) !== -1) ? "" : "none";
        }
        updateScrollMenu();
    }

    function createMacroFromTemplate(template, openEditor)
    {
        var code = template
            ? MacrosSnippets.toPlainCode(template)
            : MacrosSnippets.toPlainCode(MacrosSnippets.empty);
        Content.macrosArray.push({
            name: getNextMacroName(),
            value: code,
            guid: create_guid()
        });
        Content.current = Content.macrosArray.length - 1;
        hideTemplatesMenu();
        updateMenu();
        verifyMacros();
        saveMacros();
        if (openEditor && isPanelMode)
            openMacrosWindow();
        else if (editor && editor.focus && !macrosWindowOpen)
            editor.focus();
    }

    function getTemplateIconHtml(template)
    {
        var id = template && template.id ? template.id : "empty";
        var kind = "cell";
        var svg;
        if (id.indexOf("chart") !== -1)
        {
            kind = "chart";
            if (id === "add-chart-pie")
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 3a9 9 0 1 0 9 9h-9z\"></path><path d=\"M12 3v9h9\"></path></svg>";
            else if (id === "add-chart-line")
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 19V5\"></path><path d=\"M4 19h16\"></path><path d=\"m5 14 4-5 4 3 6-8\"></path></svg>";
            else
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 19V5\"></path><path d=\"M4 19h16\"></path><path d=\"M8 17V10\"></path><path d=\"M12 17V7\"></path><path d=\"M16 17v-4\"></path></svg>";
        }
        else if (id.indexOf("shape") !== -1 || id === "add-shape-arrow")
        {
            kind = "shape";
            if (id === "add-shape-ellipse")
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><ellipse cx=\"12\" cy=\"12\" rx=\"8\" ry=\"6\"></ellipse></svg>";
            else if (id === "add-shape-arrow")
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 12h14\"></path><path d=\"m13 6 7 6-7 6\"></path></svg>";
            else
                svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"5\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"></rect></svg>";
        }
        else if (id === "add-comment")
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 1 1 18 0z\"></path></svg>";
        }
        else if (id === "add-list")
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 6h13\"></path><path d=\"M8 12h13\"></path><path d=\"M8 18h13\"></path><path d=\"M3 6h.01\"></path><path d=\"M3 12h.01\"></path><path d=\"M3 18h.01\"></path></svg>";
        }
        else if (id === "add-table" && template.editorType === "word")
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect><path d=\"M3 9h18\"></path><path d=\"M3 15h18\"></path><path d=\"M9 3v18\"></path><path d=\"M15 3v18\"></path></svg>";
        }
        else if (id === "add-table" || id === "add-sheet" || id === "loop-rows" || id === "foreach-cells" || id === "active-cell" || id === "set-range")
        {
            kind = "cell";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect><path d=\"M3 9h18\"></path><path d=\"M3 15h18\"></path><path d=\"M9 3v18\"></path></svg>";
        }
        else if (id === "format-selection")
        {
            kind = template.editorType === "cell" ? "cell" : "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 20h16\"></path><path d=\"m7 16 5-12 5 12\"></path><path d=\"M8.5 12h7\"></path></svg>";
        }
        else if (id === "search-replace" || id === "replace-selection")
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7\"></circle><path d=\"m20 20-3-3\"></path></svg>";
        }
        else if (id === "add-paragraph" || id === "loop-paragraphs" || id === "add-heading")
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 6h16\"></path><path d=\"M4 12h12\"></path><path d=\"M4 18h8\"></path></svg>";
        }
        else if (id.indexOf("slide") !== -1 || id === "set-background")
        {
            kind = "slide";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"></rect><path d=\"M8 21h8\"></path><path d=\"M12 17v4\"></path></svg>";
        }
        else
        {
            kind = "word";
            svg = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"></path><path d=\"M14 2v6h6\"></path></svg>";
        }
        return "<span class=\"macrosEditorIcon macrosEditor-" + kind + "\" aria-hidden=\"true\">" + svg + "</span>";
    }

    function escapeHtml(value)
    {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function showTemplatesMenu()
    {
        var menu = document.getElementById("templates_menu");
        if (!menu)
            return;
        var editorType = MacrosSnippets.getEditorType();
        var templates = MacrosSnippets.getTemplates(editorType);
        var online = (window.MacrosOnline && MacrosOnline.forEditor(editorType)) || [];
        if (window.MacrosOnline && !MacrosOnline.ready())
            MacrosOnline.load().then(function ()
            {
                if (menu.style.display === "block")
                    showTemplatesMenu();
            });
        var html = "";
        for (var i = 0; i < templates.length; i++)
        {
            html += "<button type=\"button\" class=\"templates_menu_item\" data-tpl=\"" + i + "\">"
                + getTemplateIconHtml(templates[i])
                + "<span class=\"templates_menu_item_label\">"
                + window.Asc.plugin.tr(templates[i].labelKey)
                + "</span>"
                + "</button>";
        }
        if (online.length)
        {
            html += "<div class=\"templates_menu_group\">С сервера</div>";
            for (var k = 0; k < online.length; k++)
            {
                html += "<button type=\"button\" class=\"templates_menu_item\" data-tpl=\"" + (templates.length + k) + "\">"
                    + getTemplateIconHtml(online[k])
                    + "<span class=\"templates_menu_item_label\">"
                    + escapeHtml(online[k].title)
                    + "</span>"
                    + "</button>";
            }
        }
        templates = templates.concat(online);
        menu.innerHTML = html;
        menu.style.display = "block";
        var items = menu.querySelectorAll(".templates_menu_item");
        for (var j = 0; j < items.length; j++)
        {
            items[j].onclick = function ()
            {
                var idx = parseInt(this.getAttribute("data-tpl"), 10);
                createMacroFromTemplate(templates[idx], true);
            };
        }
    }

    function hideTemplatesMenu()
    {
        var menu = document.getElementById("templates_menu");
        if (menu)
            menu.style.display = "none";
    }

    function exportCurrentMacro()
    {
        if (Content.current == -1)
            return;
        var macros = Content.macrosArray[Content.current];
        var safeName = String(macros.name || "macro").replace(/[\\/:*?"<>|]/g, "_");
        var blob = new Blob([macros.value || ""], { type: "text/javascript;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = safeName + ".js";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function importMacrosFiles(fileList)
    {
        if (!fileList || !fileList.length)
            return;
        var files = Array.prototype.slice.call(fileList);
        var pending = files.length;
        files.forEach(function (file)
        {
            var reader = new FileReader();
            reader.onload = function (e)
            {
                var name = file.name.replace(/\.js$/i, "") || getNextMacroName();
                Content.macrosArray.push({
                    name: name,
                    value: String(e.target.result || ""),
                    guid: create_guid(),
                    autostart: false
                });
                pending--;
                if (pending === 0)
                {
                    Content.current = Content.macrosArray.length - 1;
                    updateMenu();
                    if (editor && editor.focus && !isPanelMode)
                        editor.focus();
                    verifyMacros();
                    saveMacros();
                }
            };
            reader.readAsText(file);
        });
    }

    function moveMacro(index, delta)
    {
        var next = index + delta;
        if (index < 0 || next < 0 || next >= Content.macrosArray.length)
            return;
        var tmp = Content.macrosArray[index];
        Content.macrosArray[index] = Content.macrosArray[next];
        Content.macrosArray[next] = tmp;
        if (Content.current === index)
            Content.current = next;
        else if (Content.current === next)
            Content.current = index;
        updateMenu();
        refreshDirtyMarks();
        saveMacros();
    }

    function flushCurrentEditorValue()
    {
        if (isPanelMode)
            return;
        if (Content.current != -1 && editor)
            Content.macrosArray[Content.current].value = editor.getValue();
    }

    function setDetachedOverlay(visible)
    {
        if (isPanelMode)
            return;
        var overlay = document.getElementById("detached_overlay");
        if (!overlay)
            return;
        overlay.style.display = visible ? "flex" : "none";
        if (editor && editor.setReadOnly)
            editor.setReadOnly(!!visible);
    }

    function reloadMacrosFromDocument()
    {
        window.Asc.plugin.executeMethod("GetMacros", [JSON.stringify(Content)], function (data) {
            try
            {
                Content = JSON.parse(data);
                for (var i = 0; i < Content.macrosArray.length; i++)
                {
                    if (Content.macrosArray[i].name === undefined)
                        Content.macrosArray[i].name = "";
                }
            }
            catch (err)
            {
                Content = { macrosArray: [], current: -1 };
            }
            updateMenu();
            snapshotSavedMacros();
            verifyMacros();
        });
    }

    function closeMacrosWindow()
    {
        macrosWindowOpen = false;
        setDetachedOverlay(false);
        if (macrosWindow && macrosWindow.id != null)
        {
            try { window.Asc.plugin.executeMethod("CloseWindow", [macrosWindow.id]); }
            catch (e) {}
        }
        macrosWindow = null;
    }

    function openMacrosWindow()
    {
        if (!window.Asc || !window.Asc.PluginWindow)
        {
            showRunError(window.Asc.plugin.tr("Window mode unavailable"));
            return;
        }
        if (Content.current < 0)
            return;
        if (macrosWindowOpen && macrosWindow)
        {
            setDetachedOverlay(true);
            return;
        }

        flushCurrentEditorValue();
        var macros = Content.macrosArray[Content.current];
        var payload = {
            index: Content.current,
            name: macros ? macros.name : "",
            value: macros ? (macros.value || "") : ""
        };
        try
        {
            localStorage.setItem("r7-macros-window-payload", JSON.stringify(payload));
            localStorage.removeItem("r7-macros-window-result");
        }
        catch (e) {}

        window.Asc.plugin.executeMethod("SetMacros", [JSON.stringify(Content)], function ()
        {
            snapshotSavedMacros();
            var base = window.location.href.split("?")[0].split("#")[0];
            var dir = base.substring(0, base.lastIndexOf("/") + 1);
            var variation = {
                url: dir + "window.html?i=" + encodeURIComponent(String(Content.current)),
                description: window.Asc.plugin.tr("MacrosTitle"),
                isVisual: true,
                isModal: true,
                isInsideMode: false,
                EditorsSupport: ["word", "cell", "slide"],
                size: [900, 640],
                buttons: [
                    { text: window.Asc.plugin.tr("Ok"), primary: true },
                    { text: window.Asc.plugin.tr("Cancel"), primary: false }
                ]
            };

            function applySavedResult(data)
            {
                if (!data || typeof data.index !== "number" || !Content.macrosArray[data.index])
                {
                    reloadMacrosFromDocument();
                    return;
                }
                Content.macrosArray[data.index].value = data.value || "";
                if (Content.current === data.index && editor)
                {
                    window.isDisable = true;
                    editor.setValue(Content.macrosArray[data.index].value);
                    window.isDisable = false;
                }
                saveMacros();
                updateMenu();
            }

            function readResultFromStorage()
            {
                try
                {
                    var raw = localStorage.getItem("r7-macros-window-result");
                    if (!raw)
                        return null;
                    localStorage.removeItem("r7-macros-window-result");
                    return JSON.parse(raw);
                }
                catch (e) { return null; }
            }

            macrosWindow = new window.Asc.PluginWindow();
            macrosWindow.attachEvent("onMacrosWindowReady", function ()
            {
                macrosWindowOpen = true;
                setDetachedOverlay(true);
                try { macrosWindow.command("onLoadMacro", payload); } catch (e) {}
            });
            macrosWindow.attachEvent("onMacrosWindowSaved", function (data)
            {
                applySavedResult(data || readResultFromStorage());
                closeMacrosWindow();
            });
            macrosWindow.attachEvent("onMacrosWindowCancel", function ()
            {
                closeMacrosWindow();
            });
            macrosWindow.show(variation);
            macrosWindowOpen = true;
            setDetachedOverlay(true);
        });
    }

    function closePackageWindow()
    {
        if (packageWindow && packageWindow.id != null)
        {
            try { window.Asc.plugin.executeMethod("CloseWindow", [packageWindow.id]); }
            catch (e) {}
        }
        packageWindow = null;
        packageImportHandled = false;
    }

    function applyImportedPackage(payload)
    {
        if (packageImportHandled)
            return;
        payload = payload || {};
        var imported = payload.macros || [];
        if (!imported.length)
        {
            showRunError(window.Asc.plugin.tr("Package import failed"));
            return;
        }
        packageImportHandled = true;
        flushCurrentEditorValue();
        if (payload.mode === "replace")
            Content.macrosArray = [];
        for (var i = 0; i < imported.length; i++)
        {
            Content.macrosArray.push({
                name: imported[i].name || getNextMacroName(),
                value: imported[i].value || "",
                autostart: !!imported[i].autostart,
                guid: create_guid()
            });
        }
        Content.current = Content.macrosArray.length - 1;
        window.Asc.plugin.executeMethod("SetMacros", [JSON.stringify(Content)], function ()
        {
            snapshotSavedMacros();
            updateMenu();
            verifyMacros();
            closePackageWindow();
        });
    }

    function readPackageImportFromStorage()
    {
        try
        {
            var raw = localStorage.getItem("r7-macros-package-import");
            if (!raw)
                return null;
            localStorage.removeItem("r7-macros-package-import");
            return JSON.parse(raw);
        }
        catch (e) { return null; }
    }

    function downloadBlob(bytes, fileName, mime)
    {
        var blob = new Blob([bytes], { type: mime || "application/octet-stream" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function notifyPackageWindow(eventName)
    {
        if (!packageWindow)
            return;
        try { packageWindow.command(eventName); }
        catch (e) {}
    }

    function exportPackageFromParent()
    {
        flushCurrentEditorValue();
        if (!window.R7MacrosPackage)
        {
            notifyPackageWindow("onPackageExportFailed");
            return;
        }
        window.Asc.plugin.executeMethod("GetMacros", [JSON.stringify(Content)], function (data)
        {
            try
            {
                var content = JSON.parse(data || "{}");
                var bytes = R7MacrosPackage.pack(content.macrosArray || []);
                downloadBlob(bytes, "macros.r7m");
                notifyPackageWindow("onPackageExported");
            }
            catch (e)
            {
                notifyPackageWindow("onPackageExportFailed");
            }
        });
    }

    function openPackageWindow()
    {
        if (!window.Asc || !window.Asc.PluginWindow)
        {
            showRunError(window.Asc.plugin.tr("Window mode unavailable"));
            return;
        }
        if (packageWindow)
            return;
        packageImportHandled = false;
        try { localStorage.removeItem("r7-macros-package-import"); } catch (e) {}

        var base = window.location.href.split("?")[0].split("#")[0];
        var dir = base.substring(0, base.lastIndexOf("/") + 1);
        var variation = {
            url: dir + "package.html",
            description: window.Asc.plugin.tr("Macros package"),
            isVisual: true,
            isModal: true,
            isInsideMode: false,
            EditorsSupport: ["word", "cell", "slide"],
            size: [440, 460],
            buttons: [
                { text: window.Asc.plugin.tr("Close"), primary: false }
            ]
        };

        packageWindow = new window.Asc.PluginWindow();
        packageWindow.attachEvent("onPackageImported", function (data)
        {
            applyImportedPackage(data || readPackageImportFromStorage());
        });
        packageWindow.attachEvent("onPackageCancel", function ()
        {
            closePackageWindow();
        });
        packageWindow.attachEvent("onPackageExportRequest", function ()
        {
            exportPackageFromParent();
        });
        packageWindow.show(variation);

        var poll = setInterval(function ()
        {
            if (!packageWindow || packageImportHandled)
            {
                clearInterval(poll);
                return;
            }
            var stored = readPackageImportFromStorage();
            if (stored)
            {
                clearInterval(poll);
                applyImportedPackage(stored);
            }
        }, 300);
    }

    function refreshDirtyMarks()
    {
        var dirtyTitle = window.Asc.plugin.tr("Unsaved");
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            var item = document.getElementById("item" + i);
            if (!item)
                continue;
            var dirty = isMacroDirty(Content.macrosArray[i]);
            item.classList.toggle("macrosDirty", dirty);
            var dot = item.querySelector(".macrosDirtyDot");
            if (dot)
                dot.title = dirty ? dirtyTitle : "";
        }
        updateSaveButtonState();
    }

    window.__macrosEditorOnChange = function() {
        
        if (Content.current == -1 || window.isDisable)
            return;

        Content.macrosArray[Content.current].value = editor.getValue();
        refreshDirtyMarks();

    };
    if (editor && !window.__macrosEditorChangeBound) {
        editor.onChange(window.__macrosEditorOnChange);
        window.__macrosEditorChangeBound = true;
    }
    function create_guid(a,b)
    {
       for(b=a='';a++<36;b+=a*51&52?(a^15?8^Math.random()*(a^20?16:4):4).toString(16):'');
       return b
    };

    function updateMenu()
    {
        if (Content.current < 0)
            Content.current = 0;
        if (Content.current >= Content.macrosArray.length)
            Content.current = Content.macrosArray.length - 1;
            
        var menuContent = "";
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            if (!Content.macrosArray[i]["guid"])
                Content.macrosArray[i]["guid"] = create_guid();
            var dirty = isMacroDirty(Content.macrosArray[i]);
            var autostart = !!Content.macrosArray[i].autostart;
            var cl = "macros"
                + (i == Content.current ? " macrosSelected" : "")
                + (dirty ? " macrosDirty" : "")
                + (autostart ? " macrosAutostart" : "");
			var name = $('<div/>').text(Content.macrosArray[i].name).html();
            var title = name.replace(/"/g, "&quot;");
            var actions = "";
            if (isPanelMode)
            {
                actions = "<span class=\"macrosActions\" ondblclick=\"event.stopPropagation();\">"
                    + "<button type=\"button\" class=\"macrosActionBtn\" title=\"" + window.Asc.plugin.tr("Run") + "\" onclick=\"event.stopPropagation(); window.onItemRun(" + i + ");\">"
                    + "<svg class=\"icon icon-fill\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 5.14v13.72L19 12 8 5.14z\"></path></svg>"
                    + "</button>"
                    + "<button type=\"button\" class=\"macrosActionBtn\" title=\"" + window.Asc.plugin.tr("Edit") + "\" onclick=\"event.stopPropagation(); window.onItemEdit(" + i + ");\">"
                    + "<svg class=\"icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 20h9\"></path><path d=\"M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z\"></path></svg>"
                    + "</button>"
                    + "<button type=\"button\" class=\"macrosActionBtn\" title=\"" + window.Asc.plugin.tr("Rename") + "\" onclick=\"event.stopPropagation(); window.onItemRename(" + i + ");\">"
                    + "<svg class=\"icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 20h16\"></path><path d=\"m7 16 5-12 5 12\"></path><path d=\"M8.5 12h7\"></path></svg>"
                    + "</button>"
                    + "<button type=\"button\" class=\"macrosActionBtn macrosActionBtnDanger\" title=\"" + window.Asc.plugin.tr("Delete") + "\" onclick=\"event.stopPropagation(); window.onItemDelete(" + i + ");\">"
                    + "<svg class=\"icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 6h18\"></path><path d=\"M8 6V4h8v2\"></path><path d=\"M19 6l-1 14H6L5 6\"></path><path d=\"M10 11v6\"></path><path d=\"M14 11v6\"></path></svg>"
                    + "</button>"
                    + "</span>";
            }
            var item = "<div class=\"" + cl + "\" id=\"item" + i + "\" title=\"" + title + "\" onclick=\"window.onItemClick(" + i + ");\""
                + (isPanelMode ? " ondblclick=\"window.onItemEdit(" + i + ");\"" : "")
                + ">"
                + "<span class=\"macrosName\">" + name + "</span>"
                + "<span class=\"macrosAutostartMark\" title=\"" + window.Asc.plugin.tr("Autostart") + "\">"
                + "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M13 2L4 14h7l-1 8 10-12h-7l0-8z\"></path></svg>"
                + "</span>"
                + "<span class=\"macrosDirtyDot\" title=\"" + (dirty ? window.Asc.plugin.tr("Unsaved") : "") + "\"></span>"
                + actions
                + "</div>";
            menuContent += item;
        }
        
        var elem = document.getElementById("menu_content");
        elem.innerHTML = menuContent;
        
        onItemClick(Content.current, true);
        applyMacrosFilter();
        updateScrollMenu();
    }

    function onItemClick(index, isAttack)
    {
        if (index != Content.current || isAttack)
        {
            for (var i = 0; i < Content.macrosArray.length; i++)
            {
                var elem = document.getElementById("item" + i);
                if (i == index)
                {
                    elem.classList.add("macrosSelected");
                }
                else if (i == Content.current)
                {
                    elem.classList.remove("macrosSelected");
                }
            }
            Content.current = index;
        }
        
        updateToolbarState();
        hideRunError();

        if (-1 == Content.current)
        {
            window.isDisable = true;
            editor.setValue('');
            editor.setReadOnly(true);
            window.isDisable = false;
        }
        else
        {
            window.isDisable = true;
            editor.setValue(Content.macrosArray[index].value);
            editor.setReadOnly(!!macrosWindowOpen);
            window.isDisable = false;
            if (!macrosWindowOpen && !isPanelMode)
                editor.focus();
        }
        verifyMacros();
        editor.clearSelection();
    }

    function updateToolbarState()
    {
        var hasMacro = Content.current != -1;
        var buttonRun = document.getElementById("button_run");
        var autostartWrap = document.getElementById("autostart_wrap");
        var checkboxAutostart = document.getElementById("checkbox_autostart");
        var buttonSign = document.getElementById("button_sign");
        var actionButtons = ["button_copy", "button_rename", "button_delete", "button_undo", "button_redo", "button_export", "button_format"];

        actionButtons.forEach(function (id) {
            var btn = document.getElementById(id);
            if (btn)
                btn.disabled = !hasMacro;
        });

        if (autostartWrap)
            autostartWrap.style.display = hasMacro ? "inline-flex" : "none";

        if (checkboxAutostart) {
            checkboxAutostart.checked = hasMacro && !!Content.macrosArray[Content.current].autostart;
            checkboxAutostart.disabled = !hasMacro;
        }

        if (buttonSign)
            buttonSign.style.display = (hasMacro && window.isModeSafe) ? "inline-flex" : "none";

        updateSaveButtonState();

        if (window.isModeBlocked || window.isModeSafe)
            buttonRun.setAttribute("disabled", "disabled");
        else if (hasMacro)
            buttonRun.removeAttribute("disabled");
        else
            buttonRun.setAttribute("disabled", "disabled");
    }
    window.onItemClick = onItemClick;
    window.onItemEdit = function (index)
    {
        onItemClick(index, true);
        openMacrosWindow();
    };
    window.onItemRun = function (index)
    {
        onItemClick(index, true);
        runCurrentMacro();
    };
    window.onItemRename = function (index)
    {
        onItemClick(index, true);
        showRename();
    };
    window.onItemDelete = function (index)
    {
        onItemClick(index, true);
        var deleteBtn = document.getElementById("button_delete");
        if (deleteBtn)
            deleteBtn.click();
    };

    async function isModeBlockedMacroses() {
        return await new Promise((resolve) => {
            window.Asc.plugin.executeMethod("IsModeBlockedMacroses", [], (isModeBlocked) => {
                resolve(isModeBlocked);
            });
        })
    }

    async function isModeSafeMacroses() {
        return await new Promise((resolve) => {
            window.Asc.plugin.executeMethod("IsModeSafeMacroses", [], (isModeSafe) => {
                resolve(isModeSafe);
            });
        })
    }

    function verifyMacros() {
        if (!window.isModeSafe) {
            return;
        }

        window.Asc.plugin.executeMethod("VerifyMacros", [JSON.stringify(Content.macrosArray[Content.current])], function (isVerify) {
            let buttonRun = document.getElementById("button_run");
            if (isVerify) {
                buttonRun.removeAttribute("disabled");
            } else {
                buttonRun.setAttribute("disabled", "disabled");
            }
        });
    }

    function parseInfo(list) {
        if (!Array.isArray(list)) {
            throw new Error('ECPMPINA')
        }

        return list.map(function (i) {
            try {
                if (i.Signer) {
                    i.Signer = b64parse(i.Signer)
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMPIPSR')
            }

            try {
                if (i.Issuer) {
                    i.Issuer = b64parse(i.Issuer)
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMPIPI')
            }

            try {
                if (i.Subject) {
                    i.Subject = b64parse(i.Subject)
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMPIPS')
            }

            function b64parse(str) {
                return atob(str)
                    .split('')
                    .map(function (x) {
                        var c = x.charCodeAt();
                        if (c >= 192) {
                            return c - 192 + 1040;
                        }
                        return c;
                    })
                    .map(function (c) {
                        return String.fromCharCode(c);
                    })
                    .join('');
            }
            return i;
        });
    }

    function transformList(list) {
        return list.map(function (x) {
            try {
                if (x.Signer) {
                    x.Signer = parseInfo([x.Signer]);
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMTLSR')
            }

            try {
                if (x.Issuer) {
                    x.Issuer = parseSignRaw(x.Issuer);
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMTLI')
            }

            try {
                if (x.Subject) {
                    x.Subject = parseSignRaw(x.Subject);
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMTLS')
            }

            try {
                if (x.NotAfter) {
                    x.NotAfter = parseUtcDate(x.NotAfter);
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMTLNA')
            }

            try {
                if (x.NotBefore) {
                    x.NotBefore = parseUtcDate(x.NotBefore);
                }
            } catch (err) {
                console.error(err)
                throw new Error('ECPMTLNB')
            }
            return x;
        });
    }

    function parseSignRaw(raw) {
        return Object.fromEntries(
            raw
                .split(/^(?:([А-ЯA-Z]+)=)|(?:, ([А-ЯA-Z]+)=)/)
                .filter(Boolean)
                .reduce(function (p, n, i, a) {
                    return i % 2 === 0 ? p.concat([[n, a[i + 1]]]) : p;
                }, [])
                .map(function (x) {
                    x[1] = x[1].replace(/^"/, '').replace(/"$/, '');
                    return x;
                }),
        );
    }

    function parseUtcDate(date) {
        const regex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2}) UTC$/;
        if (regex.test(date)) {
            return new Date(
                date.replace(regex, (_, p1, p2, p3, p4, p5, p6) =>
                    new Date(Date.UTC(+p3, +p2 - 1, +p1, +p4, +p5, +p6)).toISOString(),
                ),
            );
        }
        date = new Date(date);
        if (!+date) {
            return new Date('0000-00-00');
        }
        return date;
    }

    function getCeritificates(provider) {
        var list = [];
        var providerType = 0;
        var res = JSON.parse(
            window.AscDesktopEditor.execCommand(
                'kzn_unit',
                JSON.stringify({
                    method: 'get_list',
                    args: {
                        provider: provider || (providerType === 0) ? "CryptoPRO" : ((providerType === 1) ? "Native" : "OpenSSL")
                    }
                }),
            ),
        );

        if (res && res.error != null) {
            console.error(res.error);
            throw new Error(res.error)
        } else {
            list = parseInfo(res.data);
            list = transformList(list);
        }
        return list;
    }

    function getNextMacroName()
    {
        var indexMax = 0;
        var macrosTranslate = window.Asc.plugin.tr("Macros");
        for (var i = 0; i < Content.macrosArray.length; i++)
        {
            if (0 == Content.macrosArray[i].name.indexOf("Macros"))
            {
                var index = parseInt(Content.macrosArray[i].name.substr(6));
                if (!isNaN(index) && (indexMax < index))
                    indexMax = index;
            }
            else if (0 == Content.macrosArray[i].name.indexOf(macrosTranslate))
            {
                var index = parseInt(Content.macrosArray[i].name.substr(macrosTranslate.length));
                if (!isNaN(index) && (indexMax < index))
                    indexMax = index;
            }
        }
        indexMax++;
        return macrosTranslate + " " + indexMax;
    }

    document.getElementById("button_new").onclick = function(e) {
        if (e)
            e.stopPropagation();
        var menu = document.getElementById("templates_menu");
        if (menu && menu.style.display === "block")
            hideTemplatesMenu();
        else
            showTemplatesMenu();
    };
    document.getElementById("button_delete").onclick = function() {
        if (Content.current == -1)
            return;
        var name = Content.macrosArray[Content.current].name || "";
        var msg = window.Asc.plugin.tr("Confirm delete").replace("{0}", name);
        showConfirm(msg, function () {
            Content.macrosArray.splice(Content.current, 1);
            updateMenu();
            saveMacros();
        });
    };
    document.getElementById("button_rename").onclick = function() {
        showRename();
    };
    document.getElementById("checkbox_autostart").onchange = function() {
        if (Content.current == -1)
            return;
        Content.macrosArray[Content.current].autostart = this.checked;
        updateMenu();
        saveMacros();
    };

    document.getElementById("button_copy").onclick = function() {
        if (Content.current == -1)
            return;
        var src = Content.macrosArray[Content.current];
        Content.macrosArray.push({
            name: src.name + " " + window.Asc.plugin.tr("Copy suffix"),
            value: src.value,
            autostart: false
        });
        Content.current = Content.macrosArray.length - 1;
        updateMenu();
        if (editor && editor.focus)
            editor.focus();
        verifyMacros();
        saveMacros();
    };

    document.getElementById("button_undo").onclick = function() {
        if (editor && editor.undo)
            editor.undo();
    };

    document.getElementById("button_redo").onclick = function() {
        if (editor && editor.redo)
            editor.redo();
    };

    document.getElementById("button_save").onclick = function() {
        if (!hasUnsavedMacros())
            return;
        saveMacros();
    };

    document.getElementById("button_format").onclick = function() {
        formatCurrentMacro();
    };

    document.getElementById("button_export").onclick = function() {
        exportCurrentMacro();
    };
    document.getElementById("button_import_js").onclick = function() {
        document.getElementById("import_file").click();
    };

    document.getElementById("button_import").onclick = function() {
        openPackageWindow();
    };

    document.getElementById("import_file").onchange = function() {
        importMacrosFiles(this.files);
        this.value = "";
    };

    document.getElementById("macros_search").oninput = function() {
        applyMacrosFilter();
    };

    document.addEventListener("click", function (e) {
        var menu = document.getElementById("templates_menu");
        if (!menu || menu.style.display === "none")
            return;
        if (e.target && (e.target.id === "button_new" || e.target.closest && e.target.closest("#button_new")))
            return;
        if (e.target && e.target.closest && e.target.closest("#templates_menu"))
            return;
        hideTemplatesMenu();
    });
    
    document.getElementById("button_sign").onclick = function() {
        if (isMacrosSigningDisabled) {
            document.getElementById("idSignWarningMask").style.display = "block";
            document.getElementById("idSignWarning").style.display = "block";
            return;
        }

        showCert();
    };
    
    // setTimeout(showCert, 1000);

    document.getElementById("button_run").onclick = function() {
        runCurrentMacro();
    };
    document.getElementById("button_window").onclick = function() {
        openMacrosWindow();
    };

    window.__macrosRun = runCurrentMacro;
    window.__macrosRename = function () { showRename(); };
    window.__macrosNew = function () { showTemplatesMenu(); };
    window.__macrosFormat = formatCurrentMacro;

    document.getElementById("cert_ok").onclick = function() {
        unShowCert(true);
    };
    document.getElementById("cert_cancel").onclick = function() {
        unShowCert(false);
    };

    document.getElementById("rename_ok").onclick = function() {
        unShowRename(true);
    };
    document.getElementById("rename_cancel").onclick = function() {
        unShowRename(false);
    };

    document.getElementById("sign_warning_ok").onclick = function() {
        document.getElementById("idSignWarningMask").style.display = "none";
        document.getElementById("idSignWarning").style.display = "none";
    };

	document.addEventListener("keydown", function(event)
	{
		if (document.getElementById("idConfirm").style.display === "block")
		{
			if (event.keyCode === 27)
			{
				event.preventDefault();
				hideConfirm(false);
			}
			else if (event.keyCode === 13)
			{
				event.preventDefault();
				hideConfirm(true);
			}
			return;
		}

		if ( (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's')
		{
			event.preventDefault();
			event.stopPropagation();
			if (!isShowRename)
			{
				saveMacros();
			}
			return;
		}

		if (isShowRename || isShowCert)
			return;

		var key = event.key;
		var code = event.keyCode;
		var ctrl = event.ctrlKey || event.metaKey;

		if (code === 116 || key === "F5" || (ctrl && code === 13))
		{
			event.preventDefault();
			runCurrentMacro();
			return;
		}
		if (code === 113 || key === "F2")
		{
			event.preventDefault();
			showRename();
			return;
		}
		if (ctrl && event.key.toLowerCase() === "n")
		{
			event.preventDefault();
			showTemplatesMenu();
			return;
		}
		if (event.altKey && event.shiftKey && event.key.toLowerCase() === "f")
		{
			event.preventDefault();
			formatCurrentMacro();
			return;
		}
		if (event.altKey && !ctrl && (code === 38 || code === 40))
		{
			event.preventDefault();
			moveMacro(Content.current, code === 38 ? -1 : 1);
		}
	}, false);

	document.addEventListener("keyup", function(event)
	{
		if ( (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's')
		{
			event.preventDefault();
			event.stopPropagation();
		}
		verifyMacros(); // Только для визуальной блокировки кнопки run, макрос не выполнится если не подписан в движке
	}, false);

	Ps = new PerfectScrollbar("#menu_scroll", {});
    updateScrollMenu();

    function updateScrollMenu()
    {
        Ps.update();
    }

    function isMenuCollapsed()
    {
        return document.body.classList.contains("menu-collapsed");
    }

    function updateMenuToggleState()
    {
        var collapsed = isMenuCollapsed();
        var hideTitle = window.Asc.plugin.tr("Hide macros list");
        var showTitle = window.Asc.plugin.tr("Show macros list");
        var toggles = document.querySelectorAll(".js-menu-toggle");
        for (var i = 0; i < toggles.length; i++)
        {
            var title = collapsed ? showTitle : hideTitle;
            toggles[i].title = title;
            toggles[i].setAttribute("aria-label", title);
            toggles[i].setAttribute("aria-expanded", collapsed ? "false" : "true");
        }
    }

    function setMenuCollapsed(collapsed)
    {
        document.body.classList.toggle("menu-collapsed", collapsed);
        updateMenuToggleState();
        if (!collapsed)
            updateScrollMenu();
        if (editor && editor.layout)
            editor.layout();
    }

    var menuToggles = document.querySelectorAll(".js-menu-toggle");
    for (var i = 0; i < menuToggles.length; i++)
    {
        menuToggles[i].onclick = function()
        {
            setMenuCollapsed(!isMenuCollapsed());
        };
    }

    // certificate
    var isShowCert = false;
    function showCert()
    {
        if (Content.current < 0)
            return;

        showSignatureList();

        var _elem1 = document.getElementById("idCertMask");
        var _elem2 = document.getElementById("idCert");
        _elem1.style.display = "block";
        _elem2.style.display = "block";

        isShowCert = true;
    }

    function showSignatureList() {
        try {
            var ceritificates = getCeritificates();
            renderCertificates(ceritificates);
        } catch (err) {
            function isString(value) {
                return typeof value === 'string' || value instanceof String;
            }

            var msg = 'ECPMASLGL';

            if (isString(err)) {
                msg = err
            }

            if (err && err.message) {
                msg = err.message
            }

            if (err && err.error) {
                msg = err.error
            }

            console.warn(err);
            console.warn(msg);
        }
    }

    var selectedCertId = '';

    function renderCertificates(certificates) {
        let view = ''

        const selectBtn = document.getElementById('cert_ok');
        selectBtn.classList.add('disabled')

        certificates.forEach((item) => {
          let friendlyName = ''
          if (item.FriendlyName) {
            friendlyName = item.FriendlyName
          }
      
          const status = isCertValid(item) ? 'cert-item-active' : 'cert-item-inactive'
      
          view += `<div id="${item.SerialNumber}" class="cert-item ${status}">
          <div class="cert-item-subject">${item.Subject['CN']}</div>
          <div class="cert-item-issuer">${item.Issuer['CN']}</div>
      </div>`
        })
        const hub = document.getElementsByClassName('cert-list')[0]
        hub.innerHTML = view;

        hub.onclick = async (event) => {
            event.preventDefault();

            // reset select cert
            certificates.forEach((item) => {
                if (item.SerialNumber) {
                    let el = document.getElementById(item.SerialNumber);
                    el.classList.remove('cert-selected');
                }
            })

            var path = event.composedPath ? event.composedPath() : event.path;

            path.some((item) => {
                if (item && item.id) {
                    const cert = certificates.find((el) => el.SerialNumber == item.id);
                    cert && renderCertDetails(cert);
                    return true
                }
                return false
            })
          }
    }

    function renderCertDetails(cert) {
        let dls = document.getElementsByClassName('cert-info')[0]
        let dds = dls.getElementsByTagName('dd')
        const txtNotData = 'Нет данных'

        const selectBtn = document.getElementById('cert_ok');
        selectBtn.classList.add('disabled')

        // Нажали на то же самый сертификат
        if (cert.SerialNumber === selectedCertId) {
            selectedCertId = ''
            dls.classList.add('cert-noresult');
            return
        }

        selectedCertId = cert.SerialNumber || '';
        dls.classList.add('cert-noresult')
        // settings.classList.add('cert-noresult')

        for (let i = 0, len = 7; i < len; i++) {
            dds[0].innerHTML = txtNotData
        }

        if (cert) {
            let el = document.getElementById(cert.SerialNumber)
            el.classList.add('cert-selected')

            dls.classList.remove('cert-noresult')
            // settings.classList.remove('cert-noresult')

            dds[0].innerHTML = isCertValid(cert) ? window.Asc.plugin.tr("CertValid") : window.Asc.plugin.tr("CertInvalid") // Статус
            dds[1].innerHTML = cert.Subject['CN']; // Владелец сертификата
            dds[2].innerHTML = cert.Subject['O']; // Криптопровайдер
            dds[3].innerHTML = cert.Issuer['CN']; // Индентификатор криптопровайдера
            dds[4].innerHTML = cert.NotBefore.toLocaleString('ru-RU'); // Выдан
            dds[5].innerHTML = cert.NotAfter.toLocaleString('ru-RU'); // Годен до
            dds[6].innerHTML = cert.SerialNumber.replace(/^0x/, ''); // Индентификатор сертификата

            selectBtn.classList.remove('disabled')
        }
    }

    function isCertValid(item) {
        return (
          Date.now() > +new Date(item.NotBefore) && Date.now() < +new Date(item.NotAfter)
        )
    }

    function unShowCert(isOK)
    {

        let dls = document.getElementsByClassName('cert-info')[0]
        dls.classList.add('cert-noresult');
        isShowCert = false;

        var _elem1 = document.getElementById("idCertMask");
        var _elem2 = document.getElementById("idCert");
        _elem1.style.display = "none";
        _elem2.style.display = "none";

        if (Content.current < 0 || !isOK) {
            selectedCertId = '';
            return;
        }

        if (!selectedCertId) {
            return;
        }
        Content.macrosArray[Content.current].serialNumberCertificate = selectedCertId;
        window.Asc.plugin.executeMethod("SignMacros", [JSON.stringify(Content.macrosArray[Content.current])], function (data) {
            delete Content.macrosArray[Content.current].serialNumberCertificate;
            if (data && data.trim() && typeof data === 'string') {
                Content.macrosArray[Content.current].signature = data;
            }
            verifyMacros();
        });
        selectedCertId = '';
    }

    // rename
    var isShowRename = false;
    function showRename()
    {
        if (Content.current < 0)
            return;

        var _elem1 = document.getElementById("idRenameMask");
        var _elem2 = document.getElementById("idRename");
        _elem1.style.display = "block";
        _elem2.style.display = "block";
        document.getElementById("rename_text").value = Content.macrosArray[Content.current].name;
        document.getElementById("rename_text").select();

        isShowRename = true;
    }

    function unShowRename(isOK)
    {
        var value = document.getElementById("rename_text").value;

        if ((isOK && value) || !isOK) {
            var _elem1 = document.getElementById("idRenameMask");
            var _elem2 = document.getElementById("idRename");
            _elem1.style.display = "none";
            _elem2.style.display = "none";
            document.getElementById("input_error_id").style.display = "none";
            document.getElementById("rename_text").style.borderColor = "#cfcfcf";
            isShowRename = false;
        }
        

        if (Content.current < 0)
            return;

        if (isOK && value)
        {
            Content.macrosArray[Content.current].name = value;
            updateMenu();
            saveMacros();
        } else if (isOK && !value) {
            document.getElementById("input_error_id").style.display = "block";
            document.getElementById("rename_text").style.borderColor = "#d9534f";
        }

        value.value = "";
    }

    window.onresize = function()
    {
        updateScrollMenu();
        if (editor && editor.layout)
            editor.layout();
    }

    window.onkeydown = function(e)
    {
        if (isShowRename)
        {
            switch (e.keyCode)
            {
                case 27:
                {
                    unShowRename(false);
                    break;
                }
                case 13:
                {
                    unShowRename(true);
                    break;
                }
                default:
                    break;
            }
        }
    }

    window.Asc.plugin.init = async function(text)
	{
        await monacoReady;
        if (window.MacrosOnline)
            MacrosOnline.load();
        on_init_server(2);

        window.isModeBlocked = await isModeBlockedMacroses();
        window.isModeSafe = await isModeSafeMacroses();

        if (!isPanelMode)
            window.Asc.plugin.resizeWindow(undefined, undefined, 400, 300, 0, 0);

        this.executeMethod("GetMacros", [JSON.stringify(Content)], function(data) {
            
            try
            {
                Content = JSON.parse(data);

                for (var i = 0; i < Content.macrosArray.length; i++)
                {
                    var value = Content.macrosArray[i].name;
                    if (undefined === value)
                        value = "";

                    Content.macrosArray[i].name = value;
                }
            }
            catch (err)
            {
                Content = {
                    macrosArray : [],
                    current : -1
                };
            }

            window.Asc.plugin.executeMethod("GetVBAMacros", null, function(data) {
                if (data && typeof data === 'string' && data.includes('<Module')) {
                    var arr = data.split('<Module ').filter(function(el){return el.includes('Type="Procedural"')});
                    arr.forEach(function(el) {
                        var start = el.indexOf('<SourceCode>') + 12;
                        var end = el.indexOf('</SourceCode>', start);
                        var macros = el.slice(start, end);
	
                        start = el.indexOf('Name="') + 6;
                        end = el.indexOf('"', start);
                        var name = el.slice(start, end);
                        var index = Content.macrosArray.findIndex(function(macr){return macr.name == name});
                        if (index == -1) {
                            macros = macros.replace(/&amp;/g,'&');
                            macros = macros.replace(/&lt;/g,'<');
                            macros = macros.replace(/&gt;/g,'>');
                            macros = macros.replace(/&apos;/g,'\'');
                            macros = macros.replace(/&quot;/g,'"');
                            macros = macros.replace(/Attribute [\w \.="\\]*/g,'');
                            Content.macrosArray.push(
                                {
                                    name: name,
                                    value: '(function()\n{\n\t/* Enter your code here. */\n})();\n\n/*\nExecution of VBA commands does not support.\n' + macros + '*/',
                                    guid: create_guid()
                                }
                            );
                        }
                    });
                }
                updateMenu();
                snapshotSavedMacros();
                window.CustomContextMenu.init();
                if (Content.current === -1)
                {
                    createMacroFromTemplate(MacrosSnippets.empty);
                }
            });
        });

        var _textbox = document.getElementById("rename_text");
        // clear validation on input/paste
        _textbox.oninput = _textbox.onpaste = function(e)
        {
            this.style.borderColor = "";
            document.getElementById("input_error_id").style.display = "none";
        };
        // ie
        _textbox.addEventListener("paste", function(e)
        {
            this.style.borderColor = "";
            document.getElementById("input_error_id").style.display = "none";
        });
	};
	
	window.Asc.plugin.button = function(id, windowId)
	{
        if (packageWindow && windowId === packageWindow.id)
        {
            closePackageWindow();
            return;
        }

        if (macrosWindow && windowId === macrosWindow.id)
        {
            if (id == 0)
                macrosWindow.command("onSaveAndClose");
            else
                closeMacrosWindow();
            return;
        }

        if (macrosWindowOpen)
            closeMacrosWindow();
        if (packageWindow)
            closePackageWindow();

        if (id == 0)
        {
            flushCurrentEditorValue();
            this.executeMethod("SetMacros", [JSON.stringify(Content)], function(){
                window.Asc.plugin.executeCommand("close", "");    
            });
        }
        else
        {
            if (hasUnsavedMacros())
            {
                showConfirm(window.Asc.plugin.tr("Confirm unsaved close"), function () {
                    window.Asc.plugin.executeCommand("close", "");
                });
                return;
            }
            this.executeCommand("close", "");
        }
    };
    
    window.Asc.plugin.onExternalMouseUp = function()
    {
        var evt = document.createEvent("MouseEvents");
        evt.initMouseEvent("mouseup", true, true, window, 1, 0, 0, 0, 0,
            false, false, false, false, 0, null);

        document.dispatchEvent(evt);
    };
	
	window.Asc.plugin.onTranslate = function()
	{
		document.getElementById("menu_title").innerHTML = window.Asc.plugin.tr("MacrosTitle");
		document.getElementById("button_new").title = window.Asc.plugin.tr("New");
		document.getElementById("button_import").title = window.Asc.plugin.tr("Macros package");
		document.getElementById("button_undo").title = window.Asc.plugin.tr("Undo");
		document.getElementById("button_redo").title = window.Asc.plugin.tr("Redo");
		document.getElementById("button_save").title = window.Asc.plugin.tr("Save");
		document.getElementById("button_run").title = window.Asc.plugin.tr("Run");
		document.getElementById("button_format").title = window.Asc.plugin.tr("Format");
		document.getElementById("button_copy").title = window.Asc.plugin.tr("Copy");
		document.getElementById("button_export").title = window.Asc.plugin.tr("Export .js");
		document.getElementById("button_import_js").title = window.Asc.plugin.tr("Import .js files");
		document.getElementById("button_rename").title = window.Asc.plugin.tr("Rename");
		document.getElementById("button_delete").title = window.Asc.plugin.tr("Delete");
		document.getElementById("label_autostart").innerHTML = window.Asc.plugin.tr("Autostart");
		document.getElementById("macros_search").placeholder = window.Asc.plugin.tr("Search macros");
		document.getElementById("run_error_close").title = window.Asc.plugin.tr("Close");
		var overlayText = document.getElementById("detached_overlay_text");
		if (overlayText)
			overlayText.innerHTML = window.Asc.plugin.tr("Editor is open in a separate window");
		var renameLabels = document.querySelectorAll("#button_rename .toolbar_btn_label, #button_delete .toolbar_btn_label, #button_sign .toolbar_btn_label");
		if (renameLabels[0]) renameLabels[0].innerHTML = window.Asc.plugin.tr("Rename");
		if (renameLabels[1]) renameLabels[1].innerHTML = window.Asc.plugin.tr("Delete");
		if (renameLabels[2]) renameLabels[2].innerHTML = window.Asc.plugin.tr("Sign");
        document.getElementById("rename_ok").innerHTML = window.Asc.plugin.tr("Ok");
        document.getElementById("rename_cancel").innerHTML = window.Asc.plugin.tr("Cancel");
        document.getElementById("cert_ok").innerHTML = window.Asc.plugin.tr("Ok");
        document.getElementById("cert_cancel").innerHTML = window.Asc.plugin.tr("Cancel");
        document.getElementById("confirm_ok").innerHTML = window.Asc.plugin.tr("Ok");
        document.getElementById("confirm_cancel").innerHTML = window.Asc.plugin.tr("Cancel");
        document.getElementById("input_error_id").title = window.Asc.plugin.tr("Title");
        document.getElementById("button_sign").title = window.Asc.plugin.tr("Sign");
        var signLabel = document.querySelector("#button_sign .toolbar_btn_label");
        if (signLabel) signLabel.innerHTML = window.Asc.plugin.tr("Sign");
        document.getElementById("sign_warning_message").innerHTML = window.Asc.plugin.tr("SignWarning");
        document.getElementById("sign_warning_ok").innerHTML = window.Asc.plugin.tr("Ok");
        document.getElementById("menu_move_up_id").innerHTML = window.Asc.plugin.tr("Move up");
        document.getElementById("menu_move_down_id").innerHTML = window.Asc.plugin.tr("Move down");
        updateMenuToggleState();

        // Сертификаты
        let certInfo = document.getElementsByClassName('cert-info-title')[0];
        certInfo.innerHTML = window.Asc.plugin.tr("CertInfo");

        let dls = document.getElementsByClassName('cert-info')[0];

        let noSelectedCert = dls.getElementsByTagName('span')[0];
        noSelectedCert.innerHTML = window.Asc.plugin.tr("CertNoSelected");

        let dts = dls.getElementsByTagName('dt')
        dts[0].innerHTML = window.Asc.plugin.tr("CertStatus");
        dts[1].innerHTML = window.Asc.plugin.tr("CertOwner");
        dts[2].innerHTML = window.Asc.plugin.tr("CertCryptoProvider");
        dts[3].innerHTML = window.Asc.plugin.tr("CertIdCryptoProvider");
        dts[4].innerHTML = window.Asc.plugin.tr("CertDateIssued");
        dts[5].innerHTML = window.Asc.plugin.tr("CertValidUntil");
        dts[6].innerHTML = window.Asc.plugin.tr("CeryId");
    };
    
    // context menu
    window.CustomContextMenu = {
        element: null,
        visible: false,
        macrosIndex: 0,
        position: function(x, y) {
            if (!this.element)
                return;
            this.element.style.left = x + "px";
            this.element.style.top = y + "px";
            this.visible = true;
            this.element.style.display = "block";
        },
        hide: function(){
            this.visible = false;
            this.element.style.display = "none";
        },
        init: function(){
            if (this.element)
                return;
            this.element = document.getElementById("context-menu-id");
            window.addEventListener("click", function(e) {
                window.CustomContextMenu.visible && window.CustomContextMenu.hide();
            });
            window.addEventListener("contextmenu", function(e) {
                var macrosItem = e.target && e.target.closest ? e.target.closest(".macros") : null;
                if (macrosItem)
                {
                    e.preventDefault();
                    window.CustomContextMenu.macrosIndex = parseInt(macrosItem.id.substr(4));
                    document.getElementById("menu_autostart_id").innerHTML = window.Asc.plugin.tr(
                        Content.macrosArray[window.CustomContextMenu.macrosIndex].autostart ? "Unmake autostart" : "Make autostart");
                    window.CustomContextMenu.position(e.pageX, e.pageY);
                    return;
                }
                if (e.srcElement.id && (0 == e.srcElement.id.indexOf("menu_") || 0 == e.srcElement.id.indexOf("button")))
                {
                    e.preventDefault();
                }
                if (window.CustomContextMenu.visible)
                    window.CustomContextMenu.hide();
            });
        },
        onAutostartClick: function()
        {
            if (!Content.macrosArray[window.CustomContextMenu.macrosIndex])
                return;
            
            Content.macrosArray[window.CustomContextMenu.macrosIndex].autostart = 
                Content.macrosArray[window.CustomContextMenu.macrosIndex].autostart ? false : true;

            updateMenu();
            saveMacros();
        },
        onMoveUpClick: function()
        {
            moveMacro(window.CustomContextMenu.macrosIndex, -1);
        },
        onMoveDownClick: function()
        {
            moveMacro(window.CustomContextMenu.macrosIndex, 1);
        }
    };

    window.Asc.plugin.onThemeChanged = function(theme)
    {
        window.Asc.plugin.onThemeChangedBase(theme);
        var isDark = theme.type === 'dark';
        var bg = window.Asc.plugin.theme["background-normal"];
        var text = window.Asc.plugin.theme["text-normal"];
        var border = window.Asc.plugin.theme["border-divider"];
        var hover = window.Asc.plugin.theme['highlight-button-hover'];

        document.documentElement.style.setProperty('--ui-bg', bg);
        document.documentElement.style.setProperty('--ui-bg-secondary', window.Asc.plugin.theme["background-toolbar"] || bg);
        document.documentElement.style.setProperty('--ui-border', border);
        document.documentElement.style.setProperty('--ui-text', text);
        document.documentElement.style.setProperty('--ui-hover', hover);
        document.documentElement.style.setProperty('--ui-selected', isDark ? hover : '#ececec');

        $('#context-menu-id .context-menu-options').css('background-color', window.Asc.plugin.theme["background-toolbar"]);
        $('#idRename').css('background-color', window.Asc.plugin.theme["background-toolbar"]);
        $('#idRename').css('border-color', window.Asc.plugin.theme["border-toolbar-button-hover"]);
        $('#idCert').css('background-color', window.Asc.plugin.theme["background-toolbar"]);
        $('#idCert').css('border-color', window.Asc.plugin.theme["border-toolbar-button-hover"]);
        $('#idSignWarning').css('background-color', window.Asc.plugin.theme["background-toolbar"]);
        $('#idSignWarning').css('border-color', window.Asc.plugin.theme["border-toolbar-button-hover"]);
        $('#idConfirm').css('background-color', window.Asc.plugin.theme["background-toolbar"]);
        $('#idConfirm').css('border-color', window.Asc.plugin.theme["border-toolbar-button-hover"]);
        $('.run_error_banner').css({
            background: isDark ? '#5a1d1d' : '#fdecea',
            color: isDark ? '#ffb4b0' : '#a12622',
            'border-bottom-color': isDark ? '#7a2d2d' : '#f5c2c0'
        });

        if (editor)
            editor.setThemeDark(isDark);
    };

})(window, undefined);
