window.MacrosOnline = (function ()
{
    var items = [];
    var loaded = false;
    var pending = null;

    function baseUrl()
    {
        return String(window.MACROS_API_URL || "").replace(/\/$/, "");
    }

    function load()
    {
        if (loaded)
            return Promise.resolve(items);
        if (pending)
            return pending;
        var root = baseUrl();
        if (!root)
        {
            loaded = true;
            return Promise.resolve(items);
        }
        pending = fetch(root + "/api/examples?scope=online")
            .then(function (response)
            {
                if (!response.ok)
                    throw new Error("HTTP " + response.status);
                return response.json();
            })
            .then(function (list)
            {
                items = (list || []).map(function (item)
                {
                    return {
                        id: item.slug,
                        labelKey: item.title,
                        prefix: item.slug,
                        code: item.code || "",
                        editorType: item.editor,
                        title: item.title,
                        online: true
                    };
                });
                loaded = true;
                return items;
            })
            .catch(function ()
            {
                items = [];
                loaded = true;
                return items;
            });
        return pending;
    }

    return {
        load: load,
        ready: function () { return loaded; },
        forEditor: function (type)
        {
            return items.filter(function (item)
            {
                return item.editorType === type || item.editorType === "common";
            });
        }
    };
})();
