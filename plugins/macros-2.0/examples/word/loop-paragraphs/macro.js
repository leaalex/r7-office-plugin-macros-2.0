(function()
{
	var oDocument = Api.GetDocument();
	var nCount = oDocument.GetElementsCount();
	for (var i = 0; i < nCount; i++)
	{
		var oElement = oDocument.GetElement(i);
		// work with oElement
	}
})();
