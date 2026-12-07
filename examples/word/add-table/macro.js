(function()
{
	var oDocument = Api.GetDocument();
	var oTable = Api.CreateTable(3, 3);
	var oCell = oTable.GetCell(0, 0);
	var oParagraph = oCell.GetContent().GetElement(0);
	oParagraph.AddText("Header");
	oDocument.Push(oTable);
})();
