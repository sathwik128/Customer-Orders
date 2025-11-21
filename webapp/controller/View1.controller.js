sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "ns/zcustorddet/utils/formatter",
    "sap/m/MessageBox",
    "sap/ui/core/UIComponent"
], function (Controller, MessageToast, Fragment, Filter, FilterOperator, formatter, MessageBox, UIComponent) {
    "use strict";

    return Controller.extend("ns.zcustorddet.controller.View1", {

        formatter: formatter,

        onInit: function () {
            var oODataModel = this.getOwnerComponent().getModel();
            this.getView().setModel(oODataModel);

            // Use global model from Component
            this.oCustomerModel = this.getOwnerComponent().getModel("globalModel");
            this.getView().setModel(this.oCustomerModel, "customerModel");

            this.loadData();
        },

        loadData: async function () {
            var oModel = this.getView().getModel();
            var oJSONModel = this.getView().getModel("customerModel");

            var oBusyDialog = new sap.m.BusyDialog({
                title: "Loading Data",
                text: "Please wait..."
            });
            oBusyDialog.open();

            try {
                // Wait for 5 seconds before loading
                await new Promise(resolve => setTimeout(resolve, 1000));

                // Wrap OData read in a Promise to use with await
                var oData = await new Promise((resolve, reject) => {
                    oModel.read("/customerDataSet", {
                        urlParameters: { "$expand": "CUSTORDNAV" },
                        success: resolve,
                        error: reject
                    });
                });

                // Set main dataset
                oJSONModel.setProperty("/customerDataSet", oData.results);

                // Flatten products
                let aProducts = [];
                oData.results.forEach(cust => {
                    if (cust.CUSTORDNAV && cust.CUSTORDNAV.results) {
                        aProducts = aProducts.concat(cust.CUSTORDNAV.results);
                    }
                });
                oJSONModel.setProperty("/productdataSet", aProducts);

                MessageToast.show("Data loaded successfully!");
            } catch (error) {
                console.error("Error loading data:", error);
                MessageToast.show("Error loading data");
            } finally {
                oBusyDialog.close();
            }
        },



        onDelete: function () {
            var oTable = this.byId("customerTable");
            var aSelected = oTable.getSelectedContexts();

            if (aSelected.length === 0) {
                MessageToast.show("Please select a row to delete");
                return;
            }

            // Ask for confirmation before deleting
            MessageBox.confirm("Are you sure you want to delete the selected row?", {
                title: "Confirm Deletion",
                actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        var oModel = this.getView().getModel();
                        var oData = aSelected[0].getObject();
                        var sSalesId = oData.SalesId;

                        var sCustomerPath = "/customerDataSet(" + sSalesId + ")";
                        var sProductPath = "/productdataSet(" + sSalesId + ")";

                        oModel.remove(sCustomerPath, {
                            success: function () {
                                oModel.remove(sProductPath, {
                                    success: function () {
                                        MessageToast.show("Customer and Product deleted successfully!");
                                        this.loadData();
                                        oTable.removeSelections();
                                    }.bind(this),
                                    error: function () {
                                        MessageToast.show("Customer deleted, but Product delete failed!");
                                        this.loadData();
                                        oTable.removeSelections();
                                    }.bind(this)
                                });
                            }.bind(this),
                            error: function () {
                                MessageToast.show("Customer delete failed!");
                            }
                        });
                    } else {
                        MessageToast.show("Deletion cancelled");
                    }
                }.bind(this)
            });
        },
        // Open the dialog when Create button is pressed
        onCreate: function () {
            var oView = this.getView();

            if (!this._oDialog) {
                Fragment.load({
                    id: oView.getId(),
                    name: "ns.zcustorddet.fragments.CustomerProductForm",
                    controller: this
                }).then(function (oDialog) {
                    this._oDialog = oDialog;
                    oView.addDependent(this._oDialog);
                    this._oDialog.open();
                }.bind(this));
            } else {
                this._oDialog.open();
            }
        },
        // Save Create
        onSaveCustomerProduct: function () {
            var oModel = this.getView().getModel();

            var sSalesId = parseInt(this.byId("idSalesId").getValue(), 10);

            var oEntryCustomer = {
                SalesId: sSalesId,
                Firstname: this.byId("idFirstName").getValue(),
                Lastname: this.byId("idLastName").getValue(),
                Address: this.byId("idAddress").getValue(),
                PurDate: this.byId("idPurDate").getValue(),
                Paymode: this.byId("idPaymode").getValue(),
                CUSTORDNAV: {
                    results: [
                        {
                            SalesId: sSalesId,
                            ProName: this.byId("idProName").getValue(),
                            ProQuant: this.byId("idProQuant").getValue().padStart(6, "0"),
                            Price: String(parseInt(this.byId("idPrice").getValue(), 10))
                        }
                    ]
                }
            };

            oModel.create("/customerDataSet", oEntryCustomer, {
                success: function () {
                    MessageToast.show("Customer + Product created successfully");
                    this._oDialog.close();
                    this.clearCustomerProductFields(); // Clear fields after save
                    this.loadData();
                }.bind(this),
                error: function (oError) {
                    sap.m.MessageBox.error("Error creating entry");
                    console.error(oError);
                }
            });
        },

        // Cancel and close dialog
        onCancelCustomerProduct: function () {
            if (this._oDialog) {
                this._oDialog.close();
                this.clearCustomerProductFields();
            }
        },

        // clear all fields
        clearCustomerProductFields: function () {
            var aFieldIds = [
                "idSalesId", "idFirstName", "idLastName", "idAddress", "idPurDate", "idPaymode", "idProName", "idProQuant", "idPrice"
            ];

            aFieldIds.forEach(function (sId) {
                var oField = this.byId(sId);
                if (oField) {
                    oField.setValue("");
                }
            }.bind(this));
        },


        // Open Update dialog
        onUpdate: function () {
            var oTable = this.byId("customerTable");
            var aSelectedItems = oTable.getSelectedItems();

            if (!aSelectedItems.length) {
                MessageToast.show("Please select a customer to update.");
                return;
            }

            var oData = aSelectedItems[0].getBindingContext("customerModel").getObject();
            var oView = this.getView();

            if (!this._oUpdateDialog) {
                Fragment.load({
                    id: oView.getId(),
                    name: "ns.zcustorddet.fragments.CustomerProductUpdateForm",
                    controller: this
                }).then(function (oDialog) {
                    this._oUpdateDialog = oDialog;
                    oView.addDependent(this._oUpdateDialog);
                    this._fillUpdateForm(oData);
                    this._oUpdateDialog.open();
                }.bind(this));
            } else {
                this._fillUpdateForm(oData);
                this._oUpdateDialog.open();
            }
        },

        // Fill Update Form
        _fillUpdateForm: function (oData) {
            this.byId("updSalesId").setValue(oData.SalesId);
            this.byId("updFirstName").setValue(oData.Firstname);
            this.byId("updLastName").setValue(oData.Lastname);
            this.byId("updAddress").setValue(oData.Address);
            this.byId("updPurDate").setValue(oData.PurDate);
            this.byId("updPaymode").setValue(oData.Paymode);

            if (oData.CUSTORDNAV && oData.CUSTORDNAV.results && oData.CUSTORDNAV.results.length > 0) {
                var oProd = oData.CUSTORDNAV.results[0];
                this.byId("updProName").setValue(oProd.ProName);
                this.byId("updProQuant").setValue(oProd.ProQuant);
                this.byId("updPrice").setValue(oProd.Price);
            }
        },

        // Save Update
        onSaveUpdatedCustomerProduct: function () {
            var oModel = this.getView().getModel();
            var oTable = this.byId("customerTable");

            var sSalesId = parseInt(this.byId("updSalesId").getValue(), 10);

            var oEntryCustomer = {
                SalesId: sSalesId,
                Firstname: this.byId("updFirstName").getValue(),
                Lastname: this.byId("updLastName").getValue(),
                Address: this.byId("updAddress").getValue(),
                PurDate: this.byId("updPurDate").getValue(),
                Paymode: this.byId("updPaymode").getValue()
            };

            oModel.update("/customerDataSet(" + sSalesId + ")", oEntryCustomer, {
                success: function () {
                    var oEntryProduct = {
                        SalesId: sSalesId,
                        ProName: this.byId("updProName").getValue(),
                        ProQuant: this.byId("updProQuant").getValue(),
                        Price: this.byId("updPrice").getValue()
                    };

                    oModel.update("/productdataSet(" + sSalesId + ")", oEntryProduct, {
                        success: function () {
                            MessageToast.show("Customer + Product updated successfully!");
                            this._oUpdateDialog.close();
                            this.loadData();
                            oTable.removeSelections();
                        }.bind(this),
                        error: function (oErr) {
                            sap.m.MessageBox.error("Product update failed!");
                            console.error(oErr);
                        }
                    });
                }.bind(this),
                error: function (oErr) {
                    sap.m.MessageBox.error("Customer update failed!");
                    console.error(oErr);
                }
            });
        },

        onCancelUpdateCustomerProduct: function () {
            if (this._oUpdateDialog) {
                this._oUpdateDialog.close();
            }
        },

        // Search by SalesId
        // onSearch: function (oEvent) {
        //     var sQuery = oEvent.getParameter("query");
        //     var oCustomerTable = this.byId("customerTable");
        //     var oProductTable = this.byId("productTable");

        //     if (sQuery) {
        //         var oFilter = new Filter("SalesId", FilterOperator.EQ, sQuery);
        //         oCustomerTable.getBinding("items").filter([oFilter]);
        //         oProductTable.getBinding("items").filter([oFilter]);

        //     } else {
        //         oCustomerTable.getBinding("items").filter([]);
        //         oProductTable.getBinding("items").filter([]);
        //     }
        // },

        onMultiSelect: function () {
            var oMultiComboBox = this.byId("salesIdCombo");
            var aSelectedKeys = oMultiComboBox.getSelectedKeys();

            var oCustomerTable = this.byId("customerTable");
            var oProductTable = this.byId("productTable");

            var aFilters = aSelectedKeys.map(function (sKey) {
                return new Filter("SalesId", FilterOperator.EQ, sKey);
            });

            var oCombinedFilter = new sap.ui.model.Filter({
                filters: aFilters,
                and: false
            });

            oCustomerTable.getBinding("items").filter(aFilters.length ? [oCombinedFilter] : []);
            oProductTable.getBinding("items").filter(aFilters.length ? [oCombinedFilter] : []);
        },

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("query");
            var oMultiComboBox = this.byId("salesIdCombo");
            var aSelectedKeys = oMultiComboBox.getSelectedKeys();

            var oCustomerTable = this.byId("customerTable");
            var oProductTable = this.byId("productTable");

            var aFilters = [];

            if (sQuery) {
                aFilters.push(new Filter("SalesId", FilterOperator.EQ, sQuery));
            }

            aSelectedKeys.forEach(function (sKey) {
                aFilters.push(new Filter("SalesId", FilterOperator.EQ, sKey));
            });

            oCustomerTable.getBinding("items").filter(aFilters.length ? [oCombinedFilter] : []);
            oProductTable.getBinding("items").filter(aFilters.length ? [oCombinedFilter] : []);
        },

        onRowPress: function (oEvent) {
            var oSelectedData = oEvent.getSource().getBindingContext("customerModel").getObject();

            // Store selected data in global model
            var oGlobalModel = this.getOwnerComponent().getModel("globalModel");
            oGlobalModel.setProperty("/selectedCustomer", oSelectedData);

            // Navigate to Form with parameter
            this.getOwnerComponent().getRouter().navTo("Form", {
                salesId: oSelectedData.SalesId
            });
        },


        onSalesSelect: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("listItem");
            var oContext = oSelectedItem.getBindingContext("customerModel");
            var oSelectedData = oContext.getObject();

            // Save selected data to global model
            var oGlobalModel = this.getOwnerComponent().getModel("globalModel");
            oGlobalModel.setProperty("/selectedCustomer", oSelectedData);

            // Filter detail tables
            var sSalesId = oSelectedData.SalesId;
            this._filterDetailTables(sSalesId);

            // Show mid column in Flexible Column Layout
            var oFCL = this.byId("fcl");
            oFCL.setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);
        },

        _filterDetailTables: function (sSalesId) {
            var oCustomerTable = this.byId("customerTable");
            var oProductTable = this.byId("productTable");

            var oCustomerFilter = new Filter("SalesId", FilterOperator.EQ, sSalesId);
            var oProductFilter = new Filter("SalesId", FilterOperator.EQ, sSalesId);

            oCustomerTable.getBinding("items").filter([oCustomerFilter]);
            oProductTable.getBinding("items").filter([oProductFilter]);
        },

        onclick: function () {
            // Navigate to Product view
            var oRouter = UIComponent.getRouterFor(this);
            oRouter.navTo("Product");
        },
        onCloseMidColumn: function () {
            var oFCL = this.byId("fcl");
            oFCL.setLayout(sap.f.LayoutType.OneColumn);
        },

        onToggleFullScreen: function (oEvent) {
            var oButton = oEvent.getSource();
            var oFCL = this.byId("fcl");
            var sCurrentLayout = oFCL.getLayout();

            // Toggle between full screen and two-column layout
            if (sCurrentLayout === sap.f.LayoutType.TwoColumnsMidExpanded) {
                oFCL.setLayout(sap.f.LayoutType.MidColumnFullScreen);
                oButton.setIcon("sap-icon://exit-full-screen");
                oButton.setTooltip(this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("exitFullScreen"));
            } else {
                oFCL.setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);
                oButton.setIcon("sap-icon://full-screen");
                oButton.setTooltip(this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("fullScreen"));
            }
        },

        onSalesIdPress: function (oEvent) {
            // Get clicked row context
            const oContext = oEvent.getSource().getBindingContext("customerModel");
            const oCustomer = oContext.getObject();

            // Store in global model
            const oGlobalModel = this.getOwnerComponent().getModel("globalModel");
            oGlobalModel.setProperty("/selectedCustomer", oCustomer);

            // Navigate to Form with SalesId parameter
            this.getOwnerComponent().getRouter().navTo("Form", {
                salesId: oCustomer.SalesId
            });
        },

        onSearchSalesId: function (oEvent) {
            const sValue = oEvent.getParameter("query");
            if (!sValue) {
                sap.m.MessageToast.show("Please enter Sales ID");
                return;
            }

            const oCustomerModel = this.getView().getModel("customerModel");
            const aData = oCustomerModel.getProperty("/customerDataSet");

            const oMatch = aData.find(cus => cus.SalesId == sValue);
            if (!oMatch) {
                sap.m.MessageToast.show("Sales ID not found");
                return;
            }

            const oGlobalModel = this.getOwnerComponent().getModel("globalModel");
            oGlobalModel.setProperty("/selectedCustomer", oMatch);

            // FIX: pass parameter to route
            this.getOwnerComponent().getRouter().navTo("Form", {
                salesId: oMatch.SalesId
            });
        }

    });
});