sap.ui.define([
    "sap/ui/core/format/DateFormat"
], function (DateFormat) {
    "use strict";

    return {
        formatDate: function (sDate) {
            if (!sDate) return "";

            sDate = sDate.trim();

            if (sDate.length === 8) {
                var year = sDate.substring(0, 4);
                var month = sDate.substring(4, 6);
                var day = sDate.substring(6, 8);
                return day + "-" + month + "-" + year; 
            }

            // Fallback for real Date objects
            var oDate = sDate instanceof Date ? sDate : new Date(sDate);
            if (isNaN(oDate)) return sDate;

            var oDateFormat = DateFormat.getDateInstance({ pattern: "dd-MM-yyyy" });
            return oDateFormat.format(oDate);
        },

        removeLeadingZeros: function (sValue) {
            if (!sValue) return "";
            sValue = String(sValue);
            return sValue.replace(/^0+/, "");
        }
        
    };
});
