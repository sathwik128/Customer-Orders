sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "ns/zcustorddet/utils/formatter",
    "sap/m/MessageToast"
], function (Controller, JSONModel, formatter, MessageToast) {
    "use strict";

    return Controller.extend("ns.zcustorddet.controller.Form", {
        formatter: formatter,

        onInit: function () {
            const oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("Form").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function () {
            const oGlobalModel = this.getOwnerComponent().getModel("globalModel");
            const oSelectedCustomer = oGlobalModel.getProperty("/selectedCustomer");

            if (oSelectedCustomer) {
                const oFormModel = new JSONModel(oSelectedCustomer);
                this.getView().setModel(oFormModel, "formModel");
            } else {
                MessageToast.show("No customer data found.");
            }
        },

        onShowCustomerHeader: function () {
            this.byId("customerHeaderBox").setVisible(true);
            this.byId("productHeaderBox").setVisible(false);
        },

        onShowProductHeader: function () {
            this.byId("customerHeaderBox").setVisible(false);
            this.byId("productHeaderBox").setVisible(true);
        },
        onClick: function () {
            //alert("Welcome");

            var oImage = this.getView().byId("idImage");
            oImage.setVisible(true);

        },
        onRatePress: function () {
            const oRating = this.byId("idRatingDisplay");
            const oRateButton = this.byId("btnRate");

            // Enable rating
            oRating.setEnabled(true);
            sap.m.MessageToast.show("You can now rate this product.");

            // Once user gives a rating, disable again
            oRating.attachLiveChange(function () {
                sap.m.MessageToast.show("Thanks for your rating!");
                oRating.setEnabled(false);
                oRateButton.setEnabled(false);
                oRateButton.setIcon("sap-icon://favorite-2"); // changes to filled star
            });
        }

    });
});
