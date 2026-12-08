(function()
{
	var oSheet = Api.GetActiveSheet();
	var oRange = oSheet.GetUsedRange();
	oRange.ForEach(function(oCell)
	{
		var sValue = oCell.GetValue();
		// work with oCell / sValue
	});
})();
