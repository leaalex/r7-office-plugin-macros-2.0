(function()
{
	var oSheet = Api.GetActiveSheet();
	var aShapes = oSheet.GetAllShapes();
	for (var i = 0; i < aShapes.length; i++)
	{
		var oShape = aShapes[i];
		oShape.SetSize(90 * 36000, 45 * 36000);
		// work with oShape
	}
})();
