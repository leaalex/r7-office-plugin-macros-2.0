(function()
{
	var oSheet = Api.GetActiveSheet();

	// Демо-данные (раскомментируйте при необходимости):
	// var aYears = [2014, 2015, 2016];
	// var aSeries = [
	// 	{ name: "Revenue", values: [200, 240, 280] },
	// 	{ name: "Costs", values: [250, 260, 280] }
	// ];
	// oSheet.GetRange("A1").SetValue("Category");
	// for (var c = 0; c < aYears.length; c++)
	// 	oSheet.GetRangeByNumber(0, c + 1).SetValue(aYears[c]);
	// for (var r = 0; r < aSeries.length; r++)
	// {
	// 	oSheet.GetRangeByNumber(r + 1, 0).SetValue(aSeries[r].name);
	// 	for (var c = 0; c < aSeries[r].values.length; c++)
	// 		oSheet.GetRangeByNumber(r + 1, c + 1).SetValue(aSeries[r].values[c]);
	// }

	var sRange = "'" + oSheet.GetName() + "'!$A:$D";
	var oChart = oSheet.AddChart(sRange, true, "bar", 2, 100 * 36000, 70 * 36000, 5, 0, 1, 0);
	oChart.SetTitle("Overview", 13, true);
	oChart.SetLegendPos("bottom");
})();
