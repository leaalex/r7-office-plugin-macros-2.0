window.MacrosSnippets = (function ()
{
    var empty = {
        id: "empty",
        labelKey: "TemplateEmpty",
        prefix: "empty",
        code: "(function()\n{\n\t\n})();"
    };

    var byEditor = {
        cell: [
            empty,
            {
                id: "active-cell",
                labelKey: "TemplateActiveCell",
                prefix: "active-cell",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oCell = oSheet.GetActiveCell();\n\toCell.SetValue(\"${1:value}\");\n})();"
            },
            {
                id: "loop-rows",
                labelKey: "TemplateLoopRows",
                prefix: "loop-rows",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oRange = oSheet.GetUsedRange();\n\tvar nRows = oRange.GetRows().Count;\n\tfor (var i = 1; i <= nRows; i++)\n\t{\n\t\tvar oCell = oSheet.GetRange(\"A\" + i);\n\t\t// ${1:work with oCell}\n\t}\n})();"
            },
            {
                id: "set-range",
                labelKey: "TemplateSetRange",
                prefix: "set-range",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oRange = oSheet.GetRange(\"${1:A1}\");\n\toRange.SetValue(\"${2:value}\");\n})();"
            },
            {
                id: "format-selection",
                labelKey: "TemplateFormatSelection",
                prefix: "format-selection",
                code: "(function()\n{\n\tvar oRange = Api.GetSelection();\n\toRange.SetBold(true);\n\toRange.SetFontSize(${1:12});\n\toRange.SetFillColor(Api.CreateColorFromRGB(${2:255}, ${3:242}, ${4:204}));\n})();"
            },
            {
                id: "add-sheet",
                labelKey: "TemplateAddSheet",
                prefix: "add-sheet",
                code: "(function()\n{\n\tApi.AddSheet(\"${1:Sheet}\");\n\tvar oSheet = Api.GetActiveSheet();\n\toSheet.GetRange(\"A1\").SetValue(\"${2:Title}\");\n})();"
            },
            {
                id: "foreach-cells",
                labelKey: "TemplateForEachCells",
                prefix: "foreach-cells",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oRange = oSheet.GetUsedRange();\n\toRange.ForEach(function(oCell)\n\t{\n\t\tvar sValue = oCell.GetValue();\n\t\t// ${1:work with oCell / sValue}\n\t});\n})();"
            },
            {
                id: "add-chart-bar",
                labelKey: "TemplateAddChartBar",
                prefix: "add-chart-bar",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\n\t// Демо-данные (раскомментируйте при необходимости):\n\t// var aYears = [2014, 2015, 2016];\n\t// var aSeries = [\n\t// \t{ name: \"Revenue\", values: [200, 240, 280] },\n\t// \t{ name: \"Costs\", values: [250, 260, 280] }\n\t// ];\n\t// oSheet.GetRange(\"A1\").SetValue(\"Category\");\n\t// for (var c = 0; c < aYears.length; c++)\n\t// \toSheet.GetRangeByNumber(0, c + 1).SetValue(aYears[c]);\n\t// for (var r = 0; r < aSeries.length; r++)\n\t// {\n\t// \toSheet.GetRangeByNumber(r + 1, 0).SetValue(aSeries[r].name);\n\t// \tfor (var c = 0; c < aSeries[r].values.length; c++)\n\t// \t\toSheet.GetRangeByNumber(r + 1, c + 1).SetValue(aSeries[r].values[c]);\n\t// }\n\n\tvar sRange = \"'\" + oSheet.GetName() + \"'!$A$1:$D$3\";\n\tvar oChart = oSheet.AddChart(sRange, true, \"bar\", ${1:2}, 100 * 36000, 70 * 36000, 5, 0, 1, 0);\n\toChart.SetTitle(\"${2:Overview}\", 13, true);\n\toChart.SetLegendPos(\"bottom\");\n})();"
            },
            {
                id: "add-chart-pie",
                labelKey: "TemplateAddChartPie",
                prefix: "add-chart-pie",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\n\t// Демо-данные (раскомментируйте при необходимости):\n\t// var aItems = [\n\t// \t{ name: \"A\", value: 40 },\n\t// \t{ name: \"B\", value: 25 },\n\t// \t{ name: \"C\", value: 35 }\n\t// ];\n\t// oSheet.GetRange(\"A1\").SetValue(\"Item\");\n\t// oSheet.GetRange(\"B1\").SetValue(\"Value\");\n\t// for (var i = 0; i < aItems.length; i++)\n\t// {\n\t// \toSheet.GetRangeByNumber(i + 1, 0).SetValue(aItems[i].name);\n\t// \toSheet.GetRangeByNumber(i + 1, 1).SetValue(aItems[i].value);\n\t// }\n\n\tvar sRange = \"'\" + oSheet.GetName() + \"'!$A$1:$B$4\";\n\tvar oChart = oSheet.AddChart(sRange, true, \"pie\", ${1:2}, 80 * 36000, 80 * 36000, 4, 0, 1, 0);\n\toChart.SetTitle(\"${2:Share}\", 13, true);\n\toChart.SetLegendPos(\"right\");\n\toChart.SetShowDataLabels(false, false, true, true);\n})();"
            },
            {
                id: "add-chart-line",
                labelKey: "TemplateAddChartLine",
                prefix: "add-chart-line",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\n\t// Демо-данные (раскомментируйте при необходимости):\n\t// var aPoints = [\n\t// \t{ month: \"Jan\", sales: 120 },\n\t// \t{ month: \"Feb\", sales: 150 },\n\t// \t{ month: \"Mar\", sales: 170 }\n\t// ];\n\t// oSheet.GetRange(\"A1\").SetValue(\"Month\");\n\t// oSheet.GetRange(\"B1\").SetValue(\"Sales\");\n\t// for (var i = 0; i < aPoints.length; i++)\n\t// {\n\t// \toSheet.GetRangeByNumber(i + 1, 0).SetValue(aPoints[i].month);\n\t// \toSheet.GetRangeByNumber(i + 1, 1).SetValue(aPoints[i].sales);\n\t// }\n\n\tvar sRange = \"'\" + oSheet.GetName() + \"'!$A$1:$B$4\";\n\tvar oChart = oSheet.AddChart(sRange, true, \"lineNormal\", ${1:2}, 100 * 36000, 70 * 36000, 4, 0, 1, 0);\n\toChart.SetTitle(\"${2:Sales}\", 13, true);\n\toChart.SetHorAxisTitle(\"${3:Month}\", 10);\n\toChart.SetVerAxisTitle(\"${4:Value}\", 10);\n})();"
            },
            {
                id: "loop-charts",
                labelKey: "TemplateLoopCharts",
                prefix: "loop-charts",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\n\t// Демо-данные (раскомментируйте при необходимости):\n\t// var aYears = [2014, 2015, 2016];\n\t// var aSeries = [\n\t// \t{ name: \"Revenue\", values: [200, 240, 280] },\n\t// \t{ name: \"Costs\", values: [250, 260, 280] }\n\t// ];\n\t// oSheet.GetRange(\"A1\").SetValue(\"Category\");\n\t// for (var c = 0; c < aYears.length; c++)\n\t// \toSheet.GetRangeByNumber(0, c + 1).SetValue(aYears[c]);\n\t// for (var r = 0; r < aSeries.length; r++)\n\t// {\n\t// \toSheet.GetRangeByNumber(r + 1, 0).SetValue(aSeries[r].name);\n\t// \tfor (var c = 0; c < aSeries[r].values.length; c++)\n\t// \t\toSheet.GetRangeByNumber(r + 1, c + 1).SetValue(aSeries[r].values[c]);\n\t// }\n\n\tvar aCharts = oSheet.GetAllCharts();\n\tfor (var i = 0; i < aCharts.length; i++)\n\t{\n\t\tvar oChart = aCharts[i];\n\t\toChart.SetTitle(\"${1:Chart} \" + (i + 1), 12, true);\n\t\toChart.SetLegendPos(\"${2:bottom}\");\n\t}\n})();"
            },
            {
                id: "add-shape-rect",
                labelKey: "TemplateAddShapeRect",
                prefix: "add-shape-rect",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oFill = Api.CreateSolidFill(Api.CreateRGBColor(${1:79}, ${2:129}, ${3:189}));\n\tvar oStroke = Api.CreateStroke(0, Api.CreateNoFill());\n\tvar oShape = oSheet.AddShape(\"rect\", ${4:80} * 36000, ${5:40} * 36000, oFill, oStroke, ${6:1}, 0, ${7:1}, 0);\n\toShape.SetVerticalTextAlign(\"center\");\n\tvar oContent = oShape.GetContent();\n\tvar oParagraph = oContent.GetElement(0);\n\toParagraph.AddText(\"${8:Text}\");\n})();"
            },
            {
                id: "add-shape-ellipse",
                labelKey: "TemplateAddShapeEllipse",
                prefix: "add-shape-ellipse",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oFill = Api.CreateSolidFill(Api.CreateRGBColor(${1:237}, ${2:125}, ${3:49}));\n\tvar oStroke = Api.CreateStroke(12700, Api.CreateSolidFill(Api.CreateRGBColor(192, 80, 77)));\n\tvar oShape = oSheet.AddShape(\"ellipse\", ${4:60} * 36000, ${5:60} * 36000, oFill, oStroke, ${6:3}, 0, ${7:2}, 0);\n\toShape.SetVerticalTextAlign(\"center\");\n\tvar oContent = oShape.GetContent();\n\tvar oParagraph = oContent.GetElement(0);\n\toParagraph.AddText(\"${8:Note}\");\n})();"
            },
            {
                id: "add-shape-arrow",
                labelKey: "TemplateAddShapeArrow",
                prefix: "add-shape-arrow",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar oFill = Api.CreateSolidFill(Api.CreateRGBColor(${1:112}, ${2:173}, ${3:71}));\n\tvar oStroke = Api.CreateStroke(0, Api.CreateNoFill());\n\tvar oShape = oSheet.AddShape(\"rightArrow\", ${4:90} * 36000, ${5:30} * 36000, oFill, oStroke, ${6:2}, 0, ${7:4}, 0);\n\toShape.SetVerticalTextAlign(\"center\");\n\tvar oContent = oShape.GetContent();\n\tvar oParagraph = oContent.GetElement(0);\n\toParagraph.AddText(\"${8:Next}\");\n})();"
            },
            {
                id: "loop-shapes",
                labelKey: "TemplateLoopShapes",
                prefix: "loop-shapes",
                code: "(function()\n{\n\tvar oSheet = Api.GetActiveSheet();\n\tvar aShapes = oSheet.GetAllShapes();\n\tfor (var i = 0; i < aShapes.length; i++)\n\t{\n\t\tvar oShape = aShapes[i];\n\t\toShape.SetSize(${1:90} * 36000, ${2:45} * 36000);\n\t\t// ${3:work with oShape}\n\t}\n})();"
            }
        ],
        word: [
            empty,
            {
                id: "add-paragraph",
                labelKey: "TemplateAddParagraph",
                prefix: "add-paragraph",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oParagraph = Api.CreateParagraph();\n\toParagraph.AddText(\"${1:text}\");\n\toDocument.Push(oParagraph);\n})();"
            },
            {
                id: "loop-paragraphs",
                labelKey: "TemplateLoopParagraphs",
                prefix: "loop-paragraphs",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar nCount = oDocument.GetElementsCount();\n\tfor (var i = 0; i < nCount; i++)\n\t{\n\t\tvar oElement = oDocument.GetElement(i);\n\t\t// ${1:work with oElement}\n\t}\n})();"
            },
            {
                id: "replace-selection",
                labelKey: "TemplateReplaceSelection",
                prefix: "replace-selection",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oRange = oDocument.GetRangeBySelect();\n\tif (oRange)\n\t\toRange.AddText(\"${1:text}\");\n})();"
            },
            {
                id: "search-replace",
                labelKey: "TemplateSearchReplace",
                prefix: "search-replace",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\toDocument.SearchAndReplace({\n\t\tsearchString: \"${1:find}\",\n\t\treplaceString: \"${2:replace}\",\n\t\tmatchCase: ${3:false}\n\t});\n})();"
            },
            {
                id: "add-table",
                labelKey: "TemplateAddTable",
                prefix: "add-table",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oTable = Api.CreateTable(${1:3}, ${2:3});\n\tvar oCell = oTable.GetCell(0, 0);\n\tvar oParagraph = oCell.GetContent().GetElement(0);\n\toParagraph.AddText(\"${3:Header}\");\n\toDocument.Push(oTable);\n})();"
            },
            {
                id: "format-selection",
                labelKey: "TemplateFormatSelection",
                prefix: "format-selection",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oRange = oDocument.GetRangeBySelect();\n\tif (oRange)\n\t{\n\t\toRange.SetBold(true);\n\t\toRange.SetItalic(false);\n\t\toRange.SetFontSize(${1:14});\n\t}\n})();"
            },
            {
                id: "add-heading",
                labelKey: "TemplateAddHeading",
                prefix: "add-heading",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oParagraph = Api.CreateParagraph();\n\tvar oStyle = oDocument.GetStyle(\"${1:Heading 1}\");\n\tif (oStyle)\n\t\toParagraph.GetParaPr().SetStyle(oStyle);\n\toParagraph.AddText(\"${2:Title}\");\n\toDocument.Push(oParagraph);\n})();"
            },
            {
                id: "add-comment",
                labelKey: "TemplateAddComment",
                prefix: "add-comment",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\toDocument.AddComment(\"${1:Comment}\", \"${2:Author}\");\n})();"
            },
            {
                id: "add-list",
                labelKey: "TemplateAddList",
                prefix: "add-list",
                code: "(function()\n{\n\tvar oDocument = Api.GetDocument();\n\tvar oNumbering = oDocument.CreateNumbering(\"${1:numbered}\");\n\tvar oLevel = oNumbering.GetLevel(0);\n\tvar aItems = [\"${2:Item 1}\", \"${3:Item 2}\", \"${4:Item 3}\"];\n\tfor (var i = 0; i < aItems.length; i++)\n\t{\n\t\tvar oParagraph = Api.CreateParagraph();\n\t\toParagraph.AddText(aItems[i]);\n\t\toParagraph.SetNumbering(oLevel);\n\t\toDocument.Push(oParagraph);\n\t}\n})();"
            }
        ],
        slide: [
            empty,
            {
                id: "add-slide",
                labelKey: "TemplateAddSlide",
                prefix: "add-slide",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar oSlide = Api.CreateSlide();\n\toPresentation.AddSlide(oSlide);\n})();"
            },
            {
                id: "loop-slides",
                labelKey: "TemplateLoopSlides",
                prefix: "loop-slides",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar nCount = oPresentation.GetSlidesCount();\n\tfor (var i = 0; i < nCount; i++)\n\t{\n\t\tvar oSlide = oPresentation.GetSlideByIndex(i);\n\t\t// ${1:work with oSlide}\n\t}\n})();"
            },
            {
                id: "current-slide",
                labelKey: "TemplateCurrentSlide",
                prefix: "current-slide",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar oSlide = oPresentation.GetCurrentSlide();\n\t// ${1:work with oSlide}\n})();"
            },
            {
                id: "add-shape",
                labelKey: "TemplateAddShape",
                prefix: "add-shape",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar oSlide = oPresentation.GetCurrentSlide();\n\tvar oFill = Api.CreateSolidFill(Api.CreateRGBColor(${1:79}, ${2:129}, ${3:189}));\n\tvar oStroke = Api.CreateStroke(0, Api.CreateNoFill());\n\tvar oShape = Api.CreateShape(\"rect\", ${4:2000000}, ${5:1000000}, oFill, oStroke);\n\toShape.SetPosition(${6:608400}, ${7:1267200});\n\tvar oDocContent = oShape.GetContent();\n\tvar oParagraph = oDocContent.GetElement(0);\n\toParagraph.AddText(\"${8:Text}\");\n\toSlide.AddObject(oShape);\n})();"
            },
            {
                id: "set-background",
                labelKey: "TemplateSetBackground",
                prefix: "set-background",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar oSlide = oPresentation.GetCurrentSlide();\n\tvar oFill = Api.CreateSolidFill(Api.CreateRGBColor(${1:245}, ${2:245}, ${3:245}));\n\toSlide.SetBackground(oFill);\n})();"
            },
            {
                id: "loop-shapes",
                labelKey: "TemplateLoopShapes",
                prefix: "loop-shapes",
                code: "(function()\n{\n\tvar oPresentation = Api.GetPresentation();\n\tvar oSlide = oPresentation.GetCurrentSlide();\n\tvar aShapes = oSlide.GetAllShapes();\n\tfor (var i = 0; i < aShapes.length; i++)\n\t{\n\t\tvar oShape = aShapes[i];\n\t\t// ${1:work with oShape}\n\t}\n})();"
            }
        ]
    };

    function getEditorType()
    {
        try
        {
            return (window.Asc && Asc.plugin && Asc.plugin.info && Asc.plugin.info.editorType) || "cell";
        }
        catch (e)
        {
            return "cell";
        }
    }

    function withEditorType(template, editorType)
    {
        return {
            id: template.id,
            labelKey: template.labelKey,
            prefix: template.prefix,
            code: template.code,
            editorType: editorType
        };
    }

    function getTemplates(editorType)
    {
        var list = byEditor[editorType] || byEditor.cell;
        return list.map(function (tpl)
        {
            return withEditorType(tpl, editorType);
        });
    }

    function getAllTemplates()
    {
        var types = ["cell", "word", "slide"];
        var result = [];
        for (var i = 0; i < types.length; i++)
            result = result.concat(getTemplates(types[i]));
        return result;
    }

    function toPlainCode(template)
    {
        return (template.code || "").replace(/\$\{\d+:([^}]+)\}/g, "$1").replace(/\$\d+/g, "");
    }

    return {
        getTemplates: getTemplates,
        getAllTemplates: getAllTemplates,
        getEditorType: getEditorType,
        toPlainCode: toPlainCode,
        empty: empty
    };
})();
