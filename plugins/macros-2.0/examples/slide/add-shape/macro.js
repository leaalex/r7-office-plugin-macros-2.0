(function()
{
	var oPresentation = Api.GetPresentation();
	var oSlide = oPresentation.GetCurrentSlide();
	var oFill = Api.CreateSolidFill(Api.CreateRGBColor(79, 129, 189));
	var oStroke = Api.CreateStroke(0, Api.CreateNoFill());
	var oShape = Api.CreateShape("rect", 2000000, 1000000, oFill, oStroke);
	oShape.SetPosition(608400, 1267200);
	var oDocContent = oShape.GetContent();
	var oParagraph = oDocContent.GetElement(0);
	oParagraph.AddText("Text");
	oSlide.AddObject(oShape);
})();
