// sap.ui.define([
//     "sap/ui/core/UIComponent",
//     "ns/zcustorddet/model/models",
//     "sap/ui/model/odata/v2/ODataModel",
//     "sap/ui/model/json/JSONModel"
// ], function (UIComponent, models, ODataModel, JSONModel) {
//     "use strict";

//     return UIComponent.extend("ns.zcustorddet.Component", {
//         metadata: {
//             manifest: "json",
//             interfaces: [
//                 "sap.ui.core.IAsyncContentCreation"
//             ]
//         },

//         init: function () {
//             //translate headings in hindi
//             //sap.ui.getCore().getConfiguration().setLanguage("hi");

//             // Call the base component's init function
//             UIComponent.prototype.init.apply(this, arguments);

//             // Set the device model
//             this.setModel(models.createDeviceModel(), "device");

//             //Load OData model from manifest.json
//             let oDataModel = this.getModel(); // default model
//             if (!oDataModel) {
//                 // Fallback OData model if manifest loading fails
//                 oDataModel = new ODataModel("/sap/opu/odata/sap/ZDEMO2_TEST_SRV/");
//                 this.setModel(oDataModel);
//             }

//             // Create and set a shared JSON model for customer + product data
//             const oCustomerModel = new JSONModel({
//                 customerDataSet: [],
//                 productdataSet: []
//             });
//             this.setModel(oCustomerModel, "customerModel");

//             //  Initialize routing
//             this.getRouter().initialize();
//         }
//     });
// });


sap.ui.define([
    "sap/ui/core/UIComponent",
    "ns/zcustorddet/model/models",
    "sap/ui/model/json/JSONModel"
], (UIComponent, models, JSONModel) => {
    "use strict";

    return UIComponent.extend("ns.zcustorddet.Component", {
        metadata: {
            manifest: "json",
            interfaces: ["sap.ui.core.IAsyncContentCreation"]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // Global JSON models for Customer and Product
            this.setModel(new JSONModel({ customerDataSet: [], productdataSet: [] }), "globalModel");

            // enable routing
            this.getRouter().initialize();

        }
    });
});

