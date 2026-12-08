(function()
{
	var oPresentation = Api.GetPresentation();
	var oSlide = oPresentation.GetCurrentSlide();
	var oFill = Api.CreateSolidFill(Api.CreateRGBColor(245, 245, 245));
	oSlide.SetBackground(oFill);
})();
