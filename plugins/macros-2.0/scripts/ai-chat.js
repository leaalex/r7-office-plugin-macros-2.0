(function ()
{
    if (!window.MACROS_AI)
        return;

    document.documentElement.classList.add("ai-on");

    var log = document.getElementById("ai_chat_log");
    var form = document.getElementById("ai_chat_form");
    var input = document.getElementById("ai_chat_input");
    var send = document.getElementById("ai_chat_send");
    var opener = document.getElementById("button_ai");
    if (!log || !form || !input || !send)
        return;

    var collapsed = false;
    try { collapsed = localStorage.getItem("r7-ai-chat-collapsed") === "1"; }
    catch (e) {}

    function layoutEditor()
    {
        if (window.monacoEditor && window.monacoEditor.layout)
            window.monacoEditor.layout();
    }

    function applyCollapsed()
    {
        document.documentElement.classList.toggle("ai-collapsed", collapsed);
        if (opener)
        {
            opener.title = collapsed ? "Открыть агента" : "Закрыть агента";
            opener.setAttribute("aria-pressed", collapsed ? "false" : "true");
        }
        layoutEditor();
    }

    function flip()
    {
        collapsed = !collapsed;
        try { localStorage.setItem("r7-ai-chat-collapsed", collapsed ? "1" : "0"); }
        catch (e) {}
        applyCollapsed();
        if (!collapsed && input)
            input.focus();
    }

    if (opener)
        opener.addEventListener("click", flip);
    applyCollapsed();

    function editorType()
    {
        if (window.MacrosSnippets && MacrosSnippets.getEditorType)
            return MacrosSnippets.getEditorType();
        return "cell";
    }

    function readCode()
    {
        if (window.monacoEditor)
            return window.monacoEditor.getValue();
        var area = document.getElementById("code");
        return area ? area.value : "";
    }

    function writeCode(text)
    {
        if (window.monacoEditor)
        {
            window.monacoEditor.setValue(text);
            if (window.monacoEditor.focus)
                window.monacoEditor.focus();
            return;
        }
        var area = document.getElementById("code");
        if (area)
            area.value = text;
    }

    function addText(parent, value)
    {
        var text = String(value || "").replace(/^\s+|\s+$/g, "");
        if (!text)
            return;
        var node = document.createElement("div");
        node.textContent = text;
        parent.appendChild(node);
    }

    function addCode(parent, value)
    {
        var code = String(value || "").replace(/^\n+|\n+$/g, "");
        if (!code)
            return;
        var box = document.createElement("div");
        box.className = "ai_codebox";
        var bar = document.createElement("div");
        bar.className = "ai_codebox_bar";
        var label = document.createElement("span");
        label.textContent = "Код";
        var button = document.createElement("button");
        button.type = "button";
        button.className = "ai_insert";
        button.textContent = "Вставить";
        button.addEventListener("click", function ()
        {
            writeCode(code);
            button.textContent = "Вставлено";
            button.classList.add("done");
        });
        bar.appendChild(label);
        bar.appendChild(button);
        var pre = document.createElement("pre");
        pre.className = "ai_code";
        pre.textContent = code;
        box.appendChild(bar);
        box.appendChild(pre);
        parent.appendChild(box);
    }

    function takeCallTail(rest)
    {
        return /^(?:\s*\)\s*\(\s*\)|\s*\(\s*\)\s*\)|\s*\(\s*\))\s*;?/.exec(rest);
    }

    function extractFunction(text)
    {
        var start = text.search(/\(function\b|function\s*\(/);
        if (start < 0)
            return null;
        var open = text.indexOf("{", start);
        if (open < 0)
            return null;
        var depth = 0;
        for (var i = open; i < text.length; i++)
        {
            var ch = text.charAt(i);
            if (ch === "{")
                depth++;
            else if (ch === "}")
            {
                depth--;
                if (depth === 0)
                {
                    var end = i + 1;
                    var tail = takeCallTail(text.slice(end));
                    if (tail)
                        end += tail[0].length;
                    return {
                        before: text.slice(0, start),
                        code: text.slice(start, end),
                        after: text.slice(end)
                    };
                }
            }
        }
        return null;
    }

    function fillAnswer(parent, text)
    {
        var re = /```(?:javascript|js)?\s*([\s\S]*?)```/g;
        var found = false;
        var last = 0;
        var match;
        while ((match = re.exec(text)))
        {
            found = true;
            addText(parent, text.slice(last, match.index));
            var code = match[1];
            var afterFence = text.slice(re.lastIndex);
            var tail = takeCallTail(afterFence);
            if (tail && !/\)\s*;?\s*$/.test(code))
            {
                code = code.replace(/\s+$/, "") + tail[0].replace(/^\s+/, "\n");
                re.lastIndex += tail[0].length;
            }
            addCode(parent, code);
            last = re.lastIndex;
        }
        if (found)
        {
            addText(parent, text.slice(last));
            return;
        }
        var block = extractFunction(text);
        if (!block)
        {
            addText(parent, text);
            return;
        }
        addText(parent, block.before);
        addCode(parent, block.code);
        addText(parent, block.after);
    }

    function addMessage(className, text, withCode)
    {
        var wrap = document.createElement("div");
        wrap.className = "ai_msg " + className;
        if (withCode)
            fillAnswer(wrap, text);
        else
            wrap.textContent = text;
        log.appendChild(wrap);
        log.scrollTop = log.scrollHeight;
        return wrap;
    }

    input.addEventListener("keydown", function (event)
    {
        if (event.key === "Enter" && !event.shiftKey)
        {
            event.preventDefault();
            form.dispatchEvent(new Event("submit", { cancelable: true }));
        }
    });

    form.addEventListener("submit", function (event)
    {
        event.preventDefault();
        var message = input.value.trim();
        if (!message || send.disabled)
            return;
        var root = String(window.MACROS_API_URL || "").replace(/\/$/, "");
        addMessage("ai_msg_user", message, false);
        input.value = "";
        if (!root)
        {
            addMessage("", "нет связи", false);
            return;
        }
        send.disabled = true;
        var pending = addMessage("ai_msg_pending", "Думаю…", false);
        fetch(root + "/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                editor: editorType(),
                code: readCode(),
                message: message
            })
        }).then(function (response)
        {
            return response.json().then(function (data)
            {
                return { ok: response.ok, data: data };
            });
        }).then(function (result)
        {
            pending.parentNode.removeChild(pending);
            if (!result.ok)
                addMessage("", (result.data && result.data.error) || "нет связи", false);
            else
                addMessage("", (result.data && result.data.text) || "", true);
        }).catch(function ()
        {
            pending.parentNode.removeChild(pending);
            addMessage("", "нет связи", false);
        }).then(function ()
        {
            send.disabled = false;
            input.focus();
        });
    });
})();
