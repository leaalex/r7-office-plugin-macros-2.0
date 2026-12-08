(function()
{
	var oSheet = Api.GetActiveSheet();

	// Демо-данные (раскомментируйте при необходимости):
	// var aPoints = [
	// 	{ month: "Jan", sales: 120 },
	// 	{ month: "Feb", sales: 150 },
	// 	{ month: "Mar", sales: 170 }
	// ];
	// oSheet.GetRange("A1").SetValue("Month");
	// oSheet.GetRange("B1").SetValue("Sales");
	// for (var i = 0; i < aPoints.length; i++)
	// {
	// 	oSheet.GetRangeByNumber(i + 1, 0).SetValue(aPoints[i].month);
	// 	oSheet.GetRangeByNumber(i + 1, 1).SetValue(aPoints[i].sales);
	// }

	var sRange = "'" + oSheet.GetName() + "'!$A:$B";
	var oChart = oSheet.AddChart(sRange, true, "lineNormal", 2, 100 * 36000, 70 * 36000, 4, 0, 1, 0);
	oChart.SetTitle("Sales", 13, true);
	oChart.SetHorAxisTitle("Month", 10);
	oChart.SetVerAxisTitle("Value", 10);
})();
