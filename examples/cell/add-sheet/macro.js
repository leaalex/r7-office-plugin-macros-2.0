(function()
{
	Api.AddSheet("Sheet");
	var oSheet = Api.GetActiveSheet();
	oSheet.GetRange("A1").SetValue("Title");
})();
