(function()
{
	var oDocument = Api.GetDocument();
	var oParagraph = Api.CreateParagraph();
	var oStyle = oDocument.GetStyle("Heading 1");
	if (oStyle)
		oParagraph.GetParaPr().SetStyle(oStyle);
	oParagraph.AddText("Title");
	oDocument.Push(oParagraph);
})();
