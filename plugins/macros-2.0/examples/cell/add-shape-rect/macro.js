(function()
{
	var oSheet = Api.GetActiveSheet();
	var oFill = Api.CreateSolidFill(Api.CreateRGBColor(79, 129, 189));
	var oStroke = Api.CreateStroke(0, Api.CreateNoFill());
	var oShape = oSheet.AddShape("rect", 80 * 36000, 40 * 36000, oFill, oStroke, 1, 0, 1, 0);
	oShape.SetVerticalTextAlign("center");
	var oContent = oShape.GetContent();
	var oParagraph = oContent.GetElement(0);
	oParagraph.AddText("Text");
})();
