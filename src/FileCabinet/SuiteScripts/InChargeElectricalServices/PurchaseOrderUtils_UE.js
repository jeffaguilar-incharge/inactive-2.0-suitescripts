/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/runtime', 'N/ui/serverWidget', 'N/search', 'N/redirect'],
    /**
     * @param {record} record
     * @param {runtime} runtime
     * @param {serverWidget} serverWidget
     * @param {search} search
     * @param {redirect} redirect
     */
    function (record, runtime, serverWidget, search, redirect) {

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type
         * @param {Form} scriptContext.form - Current form
         * @Since 2015.2
         */
        function beforeLoad(scriptContext) {
            if (runtime.executionContext === runtime.ContextType.USER_INTERFACE && scriptContext.type === scriptContext.UserEventType.CREATE) {
                var currentRecord = scriptContext.newRecord;
                var salesOrder = currentRecord.getValue('createdfrom');

                if (salesOrder) {
                    var filters = [];

                    filters.push(search.createFilter({
                        name: 'createdfrom',
                        operator: search.Operator.IS,
                        values: salesOrder
                    }));

                    var poSearch = search.create({
                        type: 'purchaseorder',
                        filters: filters
                    });

                    var poId = null

                    poSearch.run().each(function (result) {
                        poId = result.id;

                        return false;
                    });

                    if (poId) {
                        redirect.toRecord({
                            type: record.Type.PURCHASE_ORDER,
                            id: poId,
                            isEditMode: true
                        });
                    }
                }
            }

            if (runtime.executionContext !== runtime.ContextType.USER_INTERFACE || scriptContext.type === scriptContext.UserEventType.VIEW || scriptContext.type === scriptContext.UserEventType.DELETE)
                return;

            var BUILDER_ES_WOT_ID = '1';
            var BUILDER_ES_WOT_TEXT = 'Builder - Electrical Service';
            var HOMEOWNER_ES_WOT_ID = '6';
            var HOMEOWNER_ES_WOT_TEXT = 'Homeowner - Electrical Service';

            var subconFormId = runtime.getCurrentScript().getParameter({ name: 'custscript_subcon_form' });

            var currentRecord = scriptContext.newRecord;
            var formId = currentRecord.getValue('customform');
            //log.debug('subconFormId',subconFormId);
            if (subconFormId === formId) {
                var form = scriptContext.form;

                var workOrderTypeField = form.addField({
                    id: 'custpage_work_order_type',
                    type: serverWidget.FieldType.SELECT,
                    label: 'Work Order Type'
                });

                form.insertField({
                    field: workOrderTypeField,
                    nextfield: 'custbody_workorder_type'
                });

                workOrderTypeField.isMandatory = true;

                workOrderTypeField.addSelectOption({
                    value: '',
                    text: ''
                });

                workOrderTypeField.addSelectOption({
                    value: BUILDER_ES_WOT_ID,
                    text: BUILDER_ES_WOT_TEXT
                });

                workOrderTypeField.addSelectOption({
                    value: HOMEOWNER_ES_WOT_ID,
                    text: HOMEOWNER_ES_WOT_TEXT
                });

                var workOrderType = currentRecord.getValue('custbody_workorder_type');

                if (workOrderType == BUILDER_ES_WOT_ID || workOrderType == HOMEOWNER_ES_WOT_ID)
                    currentRecord.setValue('custpage_work_order_type', workOrderType);
                else
                    currentRecord.setValue('custpage_work_order_type', '');

                var originalWorkOrderTypeField = form.getField('custbody_workorder_type');

                if (originalWorkOrderTypeField) {
                    originalWorkOrderTypeField.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                }
            }
        }

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type
         * @Since 2015.2
         */
        function beforeSubmit(scriptContext) {
            try {
                var currentRecord = scriptContext.newRecord;
                var salesOrderId = currentRecord.getValue('createdfrom');
                var createMode = (scriptContext.type === scriptContext.UserEventType.CREATE);

                if (!salesOrderId)
                    return;

                var lineCount = currentRecord.getLineCount('item');
                var lineId = 0;

                for (var j = 0; j < lineCount; j++) {
                    var soLineNum = currentRecord.getSublistValue('item', 'custcol_so_line_number', j);

                    if ( createMode && soLineNum ) {
                        log.debug('Set PO info', [salesOrderId, soLineNum]);
                        currentRecord.setSublistValue('item', 'custcol_ic_trans_created_date', j, new Date);
                        currentRecord.setSublistValue('item', 'custcol_ic_po_so_link', j, salesOrderId);
                    } else if ( createMode ) {
                        log.debug('PO info not set', [salesOrderId, soLineNum]);
                    }

                    if (soLineNum) {
                        lineId = soLineNum;
                    }
                }

                for (var j = 0; j < lineCount; j++) {
                    var soLineNum = currentRecord.getSublistValue('item', 'custcol_so_line_number', j);

                    if (!soLineNum) {
                        currentRecord.setSublistValue('item', 'custcol_so_line_number', j, ++lineId);
                    }
                }
            } catch (e) {
                log.error({
                    title: 'ERROR beforeSubmit',
                    details: e
                });
            }
        }

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type
         * @Since 2015.2
         */
        function afterSubmit(scriptContext) {
            // var currentRecord = scriptContext.newRecord;
            // var salesOrderId = currentRecord.getValue('createdfrom');

            // if (!salesOrderId)
            // 	return;

            // var lineCount = currentRecord.getLineCount('item');
            // var lineNumbers = [];

            // for (var j = 0; j < lineCount; j++) {
            // 	var soLineNum = currentRecord.getSublistValue('item', 'custcol_so_line_number', j);

            // 	if (soLineNum) {
            // 		lineNumbers[soLineNum] = true;

            // 	}
            // }

            // var salesOrder = record.load({
            // 	type: record.Type.SALES_ORDER, 
            //     id: salesOrderId,
            //     isDynamic: true
            // });

            // var newLines = [];

            // for (var j = 0; j < lineCount; j++) {
            // 	var soLineNum = currentRecord.getSublistValue('item', 'custcol_so_line_number', j);

            // 	if (soLineNum) {
            // 		var item = currentRecord.getSublistValue('item', 'item', j);
            // 		var description = currentRecord.getSublistValue('item', 'description', j);
            // 		var quantity = currentRecord.getSublistValue('item', 'quantity', j);
            // 		var amount = currentRecord.getSublistValue('item', 'amount', j);

            // 		amount = 0;

            // 		var lineObj = {};
            // 		lineObj.lineId = soLineNum;
            // 		lineObj.item = item;
            // 		lineObj.description = description;
            // 		lineObj.quantity = quantity;
            // 		lineObj.amount = amount;

            // 		newLines.push(lineObj);
            // 	}
            // }

            // var lineCount = salesOrder.getLineCount('item');

            // for (var j = 0; j < newLines.length; j++) {
            // 	var lineObj = newLines[j];

            // 	var lineId = lineObj.lineId;

            // 	var lineFound = false;

            // 	for (var s = 0; s < lineCount; s++) {
            // 		var soLineNum = salesOrder.getSublistValue('item', 'custcol_so_line_number', s);

            // 		if (lineId == soLineNum) {
            // 			log.debug('setting so line: ' + s, JSON.stringify(lineObj));

            // 			salesOrder.selectLine('item', s);			
            // 			salesOrder.setCurrentSublistValue('item', 'item', parseInt(lineObj.item));
            // 			salesOrder.setCurrentSublistValue('item', 'description', lineObj.description);
            // 			salesOrder.setCurrentSublistValue('item', 'quantity', lineObj.quantity);
            // 			salesOrder.setCurrentSublistValue('item', 'amount', lineObj.amount);
            // 			salesOrder.commitLine('item');

            // 			lineFound = true;

            // 			break;
            // 		}
            // 	}

            // 	if (lineFound)
            // 		continue;

            // 	salesOrder.selectNewLine('item');			
            // 	salesOrder.setCurrentSublistValue('item', 'item', parseInt(lineObj.item));
            // 	salesOrder.setCurrentSublistValue('item', 'description', lineObj.description);
            // 	salesOrder.setCurrentSublistValue('item', 'quantity', lineObj.quantity);
            // 	salesOrder.setCurrentSublistValue('item', 'amount', lineObj.amount);
            // 	salesOrder.setCurrentSublistValue('item', 'custcol_so_line_number', lineId);
            // 	salesOrder.commitLine('item');
            // }

            // for (var s = lineCount - 1; s >= 0; s--) {
            // 	var soLineNum = salesOrder.getSublistValue('item', 'custcol_so_line_number', s);
            // 	var sync = salesOrder.getSublistValue('item', 'custcol_keep_po_so_synced', s);

            // 	if (soLineNum && !lineNumbers[soLineNum] && sync) {
            // 		salesOrder.removeLine('item', s);
            // 	}
            // }

            // salesOrder.save();
            // log.debug('Sales Order Updated, ID: ' + salesOrderId);
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };

    });
