(function()
{
	var oDocument = Api.GetDocument();
	var oNumbering = oDocument.CreateNumbering("numbered");
	var oLevel = oNumbering.GetLevel(0);
	var aItems = ["Item 1", "Item 2", "Item 3"];
	for (var i = 0; i < aItems.length; i++)
	{
		var oParagraph = Api.CreateParagraph();
		oParagraph.AddText(aItems[i]);
		oParagraph.SetNumbering(oLevel);
		oDocument.Push(oParagraph);
	}
})();
