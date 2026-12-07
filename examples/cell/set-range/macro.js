(function()
{
	var oSheet = Api.GetActiveSheet();
	var oRange = oSheet.GetRange("A1");
	oRange.SetValue("value");
})();
