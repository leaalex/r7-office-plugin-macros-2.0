(function()
{
	var oSheet = Api.GetActiveSheet();

	// Демо-данные (раскомментируйте при необходимости):
	// var aItems = [
	// 	{ name: "A", value: 40 },
	// 	{ name: "B", value: 25 },
	// 	{ name: "C", value: 35 }
	// ];
	// oSheet.GetRange("A1").SetValue("Item");
	// oSheet.GetRange("B1").SetValue("Value");
	// for (var i = 0; i < aItems.length; i++)
	// {
	// 	oSheet.GetRangeByNumber(i + 1, 0).SetValue(aItems[i].name);
	// 	oSheet.GetRangeByNumber(i + 1, 1).SetValue(aItems[i].value);
	// }

	var sRange = "'" + oSheet.GetName() + "'!$A:$B";
	var oChart = oSheet.AddChart(sRange, true, "pie", 2, 80 * 36000, 80 * 36000, 4, 0, 1, 0);
	oChart.SetTitle("Share", 13, true);
	oChart.SetLegendPos("right");
	oChart.SetShowDataLabels(false, false, true, true);
})();
