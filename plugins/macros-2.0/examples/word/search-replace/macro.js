(function()
{
	var oDocument = Api.GetDocument();
	oDocument.SearchAndReplace({
		searchString: "find",
		replaceString: "replace",
		matchCase: false
	});
})();
