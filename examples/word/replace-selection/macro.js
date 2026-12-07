(function()
{
	var oDocument = Api.GetDocument();
	var oRange = oDocument.GetRangeBySelect();
	if (oRange)
		oRange.AddText("text");
})();
