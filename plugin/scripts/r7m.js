window.R7MacrosPackage = (function ()
{
    var encoder = new TextEncoder();
    var decoder = new TextDecoder("utf-8");

    var CRC_TABLE = (function ()
    {
        var table = new Uint32Array(256);
        for (var n = 0; n < 256; n++)
        {
            var c = n;
            for (var k = 0; k < 8; k++)
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            table[n] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes)
    {
        var crc = 0xFFFFFFFF;
        for (var i = 0; i < bytes.length; i++)
            crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    function u16(n)
    {
        return new Uint8Array([n & 0xFF, (n >>> 8) & 0xFF]);
    }

    function u32(n)
    {
        return new Uint8Array([
            n & 0xFF,
            (n >>> 8) & 0xFF,
            (n >>> 16) & 0xFF,
            (n >>> 24) & 0xFF
        ]);
    }

    function concat(parts)
    {
        var size = 0;
        for (var i = 0; i < parts.length; i++)
            size += parts[i].length;
        var out = new Uint8Array(size);
        var offset = 0;
        for (var j = 0; j < parts.length; j++)
        {
            out.set(parts[j], offset);
            offset += parts[j].length;
        }
        return out;
    }

    function safeFileName(name, index)
    {
        var base = String(name || ("macro-" + (index + 1)))
            .replace(/[\\/:*?"<>|]+/g, "_")
            .replace(/\s+/g, " ")
            .trim();
        if (!base)
            base = "macro-" + (index + 1);
        if (!/\.js$/i.test(base))
            base += ".js";
        return base;
    }

    function buildZip(files)
    {
        var localParts = [];
        var centralParts = [];
        var offset = 0;

        for (var i = 0; i < files.length; i++)
        {
            var nameBytes = encoder.encode(files[i].name);
            var data = files[i].data;
            var checksum = crc32(data);
            var localHeader = concat([
                u32(0x04034b50),
                u16(20),
                u16(0x0800),
                u16(0),
                u16(0),
                u16(0),
                u32(checksum),
                u32(data.length),
                u32(data.length),
                u16(nameBytes.length),
                u16(0),
                nameBytes
            ]);
            localParts.push(localHeader, data);

            centralParts.push(concat([
                u32(0x02014b50),
                u16(20),
                u16(20),
                u16(0x0800),
                u16(0),
                u16(0),
                u16(0),
                u32(checksum),
                u32(data.length),
                u32(data.length),
                u16(nameBytes.length),
                u16(0),
                u16(0),
                u16(0),
                u16(0),
                u32(0),
                u32(offset),
                nameBytes
            ]));

            offset += localHeader.length + data.length;
        }

        var central = concat(centralParts);
        var end = concat([
            u32(0x06054b50),
            u16(0),
            u16(0),
            u16(files.length),
            u16(files.length),
            u32(central.length),
            u32(offset),
            u16(0)
        ]);

        return concat(localParts.concat([central, end]));
    }

    function readU16(view, offset)
    {
        return view.getUint16(offset, true);
    }

    function readU32(view, offset)
    {
        return view.getUint32(offset, true);
    }

    function parseZip(buffer)
    {
        var bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
        var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        var files = [];
        var offset = 0;

        while (offset + 30 <= bytes.length)
        {
            var sig = readU32(view, offset);
            if (sig !== 0x04034b50)
                break;

            var method = readU16(view, offset + 8);
            var compSize = readU32(view, offset + 18);
            var nameLen = readU16(view, offset + 26);
            var extraLen = readU16(view, offset + 28);
            var nameStart = offset + 30;
            var name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
            var dataStart = nameStart + nameLen + extraLen;
            var dataEnd = dataStart + compSize;
            if (dataEnd > bytes.length)
                throw new Error("Invalid r7m archive");

            if (method !== 0)
                throw new Error("Unsupported compression in r7m");

            files.push({
                name: name,
                data: decoder.decode(bytes.subarray(dataStart, dataEnd))
            });
            offset = dataEnd;
        }

        if (!files.length)
            throw new Error("Empty r7m archive");
        return files;
    }

    function pack(macrosArray)
    {
        var macros = macrosArray || [];
        var used = {};
        var entries = [];
        var files = [];

        for (var i = 0; i < macros.length; i++)
        {
            var macrosItem = macros[i] || {};
            var fileName = safeFileName(macrosItem.name, i);
            var base = fileName;
            var n = 1;
            while (used[fileName.toLowerCase()])
            {
                fileName = base.replace(/\.js$/i, "") + "-" + n + ".js";
                n++;
            }
            used[fileName.toLowerCase()] = true;
            entries.push({
                file: fileName,
                name: macrosItem.name || ("Macro " + (i + 1)),
                autostart: !!macrosItem.autostart
            });
            files.push({
                name: "macros/" + fileName,
                data: encoder.encode(macrosItem.value || "")
            });
        }

        var manifest = {
            format: "r7m",
            version: 1,
            createdAt: new Date().toISOString(),
            macros: entries
        };
        files.unshift({
            name: "manifest.json",
            data: encoder.encode(JSON.stringify(manifest, null, 2))
        });

        return buildZip(files);
    }

    function unpack(buffer)
    {
        var files = parseZip(buffer);
        var byName = {};
        for (var i = 0; i < files.length; i++)
            byName[files[i].name.replace(/^\/+/, "")] = files[i].data;

        var manifestRaw = byName["manifest.json"];
        var macros = [];

        if (manifestRaw)
        {
            var manifest = JSON.parse(manifestRaw);
            var list = (manifest && manifest.macros) || [];
            for (var j = 0; j < list.length; j++)
            {
                var item = list[j] || {};
                var fileKey = item.file
                    ? ("macros/" + String(item.file).replace(/^macros\//, ""))
                    : null;
                macros.push({
                    name: item.name || (item.file || ("Macro " + (j + 1))),
                    value: fileKey && byName[fileKey] != null ? byName[fileKey] : "",
                    autostart: !!item.autostart
                });
            }
            return macros;
        }

        for (var k = 0; k < files.length; k++)
        {
            if (!/\.js$/i.test(files[k].name))
                continue;
            var shortName = files[k].name.split("/").pop().replace(/\.js$/i, "");
            macros.push({
                name: shortName,
                value: files[k].data,
                autostart: false
            });
        }
        return macros;
    }

    return {
        pack: pack,
        unpack: unpack
    };
})();
