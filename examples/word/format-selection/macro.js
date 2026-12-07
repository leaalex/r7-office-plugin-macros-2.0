(function()
{
	var oDocument = Api.GetDocument();
	var oRange = oDocument.GetRangeBySelect();
	if (oRange)
	{
		oRange.SetBold(true);
		oRange.SetItalic(false);
		oRange.SetFontSize(14);
	}
})();
