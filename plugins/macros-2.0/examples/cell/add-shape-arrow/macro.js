(function()
{
	var oSheet = Api.GetActiveSheet();
	var oFill = Api.CreateSolidFill(Api.CreateRGBColor(112, 173, 71));
	var oStroke = Api.CreateStroke(0, Api.CreateNoFill());
	var oShape = oSheet.AddShape("rightArrow", 90 * 36000, 30 * 36000, oFill, oStroke, 2, 0, 4, 0);
	oShape.SetVerticalTextAlign("center");
	var oContent = oShape.GetContent();
	var oParagraph = oContent.GetElement(0);
	oParagraph.AddText("Next");
})();
