(function()
{
	var oPresentation = Api.GetPresentation();
	var oSlide = oPresentation.GetCurrentSlide();
	var aShapes = oSlide.GetAllShapes();
	for (var i = 0; i < aShapes.length; i++)
	{
		var oShape = aShapes[i];
		// work with oShape
	}
})();
