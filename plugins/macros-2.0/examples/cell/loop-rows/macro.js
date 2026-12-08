(function()
{
	var oSheet = Api.GetActiveSheet();
	var oRange = oSheet.GetUsedRange();
	var nRows = oRange.GetRows().Count;
	for (var i = 1; i <= nRows; i++)
	{
		var oCell = oSheet.GetRange("A" + i);
		// work with oCell
	}
})();
