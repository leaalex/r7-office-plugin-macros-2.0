(function()
{
	var oSheet = Api.GetActiveSheet();
	var oFill = Api.CreateSolidFill(Api.CreateRGBColor(237, 125, 49));
	var oStroke = Api.CreateStroke(12700, Api.CreateSolidFill(Api.CreateRGBColor(192, 80, 77)));
	var oShape = oSheet.AddShape("ellipse", 60 * 36000, 60 * 36000, oFill, oStroke, 3, 0, 2, 0);
	oShape.SetVerticalTextAlign("center");
	var oContent = oShape.GetContent();
	var oParagraph = oContent.GetElement(0);
	oParagraph.AddText("Note");
})();
