(function()
{
	var oPresentation = Api.GetPresentation();
	var nCount = oPresentation.GetSlidesCount();
	for (var i = 0; i < nCount; i++)
	{
		var oSlide = oPresentation.GetSlideByIndex(i);
		// work with oSlide
	}
})();
