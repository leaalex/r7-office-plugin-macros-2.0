(function ()
{
    if (!window.MACROS_AI)
        return;

    document.documentElement.classList.add("ai-on", "ai-collapsed");

    var log = document.getElementById("ai_chat_log");
    var form = document.getElementById("ai_chat_form");
    var input = document.getElementById("ai_chat_input");
    var send = document.getElementById("ai_chat_send");
    var opener = document.getElementById("button_ai");
    var chat = document.getElementById("ai_chat");
    if (!log || !form || !input || !send || !chat)
        return;

    var collapsed = true;
    var consented = false;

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

    function apiRoot()
    {
        return String(window.MACROS_API_URL || "").replace(/\/$/, "");
    }

    function hostLabel(root)
    {
        try { return new URL(root).host; }
        catch (e) { return root; }
    }

    function make(tag, className, text)
    {
        var node = document.createElement(tag);
        if (className)
            node.className = className;
        if (text)
            node.textContent = text;
        return node;
    }

    var linkDot = make("span", "ai_link_dot wait");
    var linkText = make("span", "ai_link_text", "проверка");
    linkText.setAttribute("aria-live", "polite");
    var link = make("div", "ai_link");
    link.appendChild(linkDot);
    link.appendChild(linkText);
    chat.insertBefore(link, chat.firstChild);

    var accessKeyName = "r7-macros-ai-key";
    function readKey()
    {
        try { return String(localStorage.getItem(accessKeyName) || "").trim(); }
        catch (e) { return ""; }
    }
    function writeKey(value)
    {
        try
        {
            if (value)
                localStorage.setItem(accessKeyName, value);
            else
                localStorage.removeItem(accessKeyName);
        }
        catch (e) {}
    }
    var keyInput = make("input");
    keyInput.type = "password";
    keyInput.placeholder = "Ключ доступа";
    keyInput.autocomplete = "off";
    keyInput.spellcheck = false;
    var keySave = make("button", "", "Сохранить");
    keySave.type = "button";
    var keyForget = make("button", "quiet", "Забыть");
    keyForget.type = "button";
    var keyNote = make("div", "ai_key_note");
    var keyBox = make("div", "ai_key");
    keyBox.appendChild(keyInput);
    keyBox.appendChild(keySave);
    keyBox.appendChild(keyForget);
    keyBox.appendChild(keyNote);
    chat.insertBefore(keyBox, link.nextSibling);
    function paintKey()
    {
        var saved = readKey();
        var has = saved.length > 0;
        keyInput.hidden = has;
        keySave.hidden = has;
        keyForget.hidden = !has;
        keyNote.textContent = has
            ? ("Ключ " + saved.slice(0, 11) + "… сохранён в этом Р7 и не попадает в документ.")
            : "Вставьте ключ из админки. Он сохранится в этом Р7 и не попадёт в документ.";
    }
    keySave.addEventListener("click", function ()
    {
        var value = keyInput.value.trim();
        if (!value)
            return;
        writeKey(value);
        keyInput.value = "";
        paintKey();
    });
    keyForget.addEventListener("click", function ()
    {
        writeKey("");
        paintKey();
        keyInput.focus();
    });
    keyInput.addEventListener("keydown", function (event)
    {
        if (event.key === "Enter")
        {
            event.preventDefault();
            keySave.click();
        }
    });
    paintKey();

    var buttonDot = make("span", "ai_link_dot wait");
    if (opener)
        opener.appendChild(buttonDot);

    function setLink(state, text)
    {
        linkDot.className = "ai_link_dot " + state;
        buttonDot.className = "ai_link_dot " + state;
        linkText.textContent = text;
    }

    var checkSeq = 0;
    function checkLink()
    {
        var root = apiRoot();
        var seq = ++checkSeq;
        if (!root)
        {
            setLink("off", "нет адреса");
            return;
        }
        var host = hostLabel(root);
        setLink("wait", host + " · проверка");
        var ctrl = typeof AbortController === "function" ? new AbortController() : null;
        var timer = setTimeout(function ()
        {
            if (ctrl)
                ctrl.abort();
        }, 4000);
        fetch(root + "/api/plugins", ctrl ? { signal: ctrl.signal } : undefined).then(function (response)
        {
            if (seq !== checkSeq)
                return;
            setLink(response.ok ? "on" : "off", host + (response.ok ? " · на связи" : " · нет связи"));
        }).catch(function ()
        {
            if (seq !== checkSeq)
                return;
            setLink("off", host + " · нет связи");
        }).then(function ()
        {
            clearTimeout(timer);
        });
    }

    checkLink();
    setInterval(checkLink, 20000);

    var consentHost = make("div", "ai_consent_host");
    var consent = make("div", "ai_consent");
    consent.hidden = true;
    var card = make("div", "ai_consent_card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    var title = make("div", "ai_consent_title", "Подключение к серверу");
    title.id = "ai_consent_title";
    card.setAttribute("aria-labelledby", "ai_consent_title");
    var consentText = make("p", "ai_consent_text", "На сервер отправятся вопрос и код открытого макроса. Имя и файл документа не передаются, переписка не сохраняется. Отправка анонимная. Нажимая «Согласен», вы это разрешаете.");
    var actions = make("div", "ai_consent_actions");
    var deny = make("button", "ai_consent_deny", "Не сейчас");
    deny.type = "button";
    var agree = make("button", "ai_consent_agree", "Согласен");
    agree.type = "button";
    actions.appendChild(deny);
    actions.appendChild(agree);
    card.appendChild(title);
    card.appendChild(consentHost);
    card.appendChild(consentText);
    card.appendChild(actions);
    consent.appendChild(card);
    document.body.appendChild(consent);

    function showConsent()
    {
        var root = apiRoot();
        consentHost.textContent = root ? ("Сервер: " + hostLabel(root)) : "Адрес сервера не задан.";
        consent.hidden = false;
        agree.focus();
    }

    function hideConsent()
    {
        consent.hidden = true;
    }

    function closePanel()
    {
        collapsed = true;
        consented = false;
        hideConsent();
        applyCollapsed();
    }

    function openPanel()
    {
        collapsed = false;
        applyCollapsed();
        checkLink();
        if (input)
            input.focus();
    }

    function flip()
    {
        if (!consent.hidden)
        {
            closePanel();
            return;
        }
        if (!collapsed)
        {
            closePanel();
            return;
        }
        showConsent();
    }

    deny.addEventListener("click", closePanel);
    agree.addEventListener("click", function ()
    {
        consented = true;
        hideConsent();
        openPanel();
    });
    consent.addEventListener("click", function (event)
    {
        if (event.target === consent)
            closePanel();
    });
    document.addEventListener("keydown", function (event)
    {
        if (event.key === "Escape" && !consent.hidden)
            closePanel();
    });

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
        if (!consented)
        {
            showConsent();
            return;
        }
        if (!readKey())
        {
            addMessage("", "Сначала сохраните ключ доступа", false);
            keyInput.hidden = false;
            keyInput.focus();
            return;
        }
        var root = apiRoot();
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
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + readKey()
            },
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
