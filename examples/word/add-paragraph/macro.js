(function()
{
	var oDocument = Api.GetDocument();
	var oParagraph = Api.CreateParagraph();
	oParagraph.AddText("text");
	oDocument.Push(oParagraph);
})();
