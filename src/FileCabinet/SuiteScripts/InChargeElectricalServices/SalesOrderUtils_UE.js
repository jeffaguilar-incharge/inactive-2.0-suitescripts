/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/search', 'N/format'],
	/**
	 * @param {record} record
	 * @param {search} search
	 * @param {format} format
	 */
	function(record, search, format) {
	   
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
			if (scriptContext.type == scriptContext.UserEventType.COPY) {
				var currentRecord = scriptContext.newRecord;
				
				var lineCount = currentRecord.getLineCount('item');
				
				for (var j = 0; j < lineCount; j++) {
					currentRecord.setSublistValue('item', 'custcol_so_line_number', j, '');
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

		function updateSOCost(currentRecord, oldRec, contextType) {
			//Replaces WorkFlow: SO to Cost Queue when ready
			const WOStatusCostReady = ['3','4','8','9']; //Scheduled - Ready, Completed - Billable, Completed - Not Billable, Printed
			//might need to change this to completed [4,8] only, not all sos play by the rules 
			//could look to see if custbody_ic_plan_prep_complete is set for 3 and 9
			//might get complicated
			//update all saved searches and the script
			try {
				var subsid = currentRecord.getValue('subsidiary');
				var inlinedit = (contextType == 'xedit');				
				if (inlinedit) {	
					recfields = currentRecord.getFields();					
					if (recfields.indexOf('custbody_ic_wo_status') === -1) {
						return;
					}
				}
				if (subsid !== 5) { //not AMS, blank for inlinedit
					if (currentRecord.id && oldRec) { //oldRec will be null for create, !currentRecord.id
						var wostatus_old = oldRec.getValue('custbody_ic_wo_status'); 
					} else {
						var wostatus_old = '';
					}
					
					var wostatus_new = currentRecord.getValue('custbody_ic_wo_status');  //both blank for AMS, required for other forms
					//log.debug('wo_status', [contextType,currentRecord.id, wostatus_old, wostatus_new]);													
					if ( (wostatus_new !== '') && (wostatus_new != wostatus_old)) {
						var cready_new = (WOStatusCostReady.indexOf(wostatus_new) !== -1); //includes not supported in 2.x
						var cready_old = (WOStatusCostReady.indexOf(wostatus_old) !== -1); //false if empty
						if (inlinedit) {  //only have access to custbody_ic_wo_status in inlinedit
							var soLookup = search.lookupFields(
								{
									type: record.Type.SALES_ORDER,
									id: currentRecord.id,
									columns:
										[
											'custbody_ic_so_cost_calc_queue',
											'custbody_ic_so_cost_locked',
											'custbody_ic_so_cost_modified'
										]
								});
								
							var inqueue = soLookup['custbody_ic_so_cost_calc_queue'];
							var slocked = soLookup['custbody_ic_so_cost_locked'];
							var lastcostupdate = soLookup['custbody_ic_so_cost_modified'];
						} else {
							var inqueue = currentRecord.getValue('custbody_ic_so_cost_calc_queue');
							var slocked = currentRecord.getValue('custbody_ic_so_cost_locked');
							var lastcostupdate = currentRecord.getValue('custbody_ic_so_cost_modified');
						}
						
						//log.debug('cready', [currentRecord.id, cready_old,cready_new, inqueue, slocked, lastcostupdate]);
						if ( !cready_old && cready_new && !inqueue && !slocked ) {
							currentRecord.setValue('custbody_ic_so_cost_calc_queue',true);
							log.debug('action',[currentRecord.id,'set queue to true']);
						} else if ( cready_old && !cready_new && (inqueue || slocked) ) { //or custbody_ic_so_cost_modified is not blank?
							currentRecord.setValue('custbody_ic_so_cost_locked',false);
							currentRecord.setValue('custbody_ic_so_cost_calc_queue',false);
							//var datenow = new Date();
							currentRecord.setValue('custbody_ic_so_cost_modified',''); //this will not trigger project update if blanked
							//below not getting set per permissions
							currentRecord.setValue('custbody_ic_so_cost_audit','');
							currentRecord.setValue('custbody_ic_so_cost_main','');
							currentRecord.setValue('custbody_ic_so_cost_material','');
							currentRecord.setValue('custbody_ic_so_cost_copper','');
							currentRecord.setValue('custbody_ic_so_cost_copperweld','');
							currentRecord.setValue('custbody_ic_so_tr_cost','');
							log.debug('action',[currentRecord.id,'reset values']);
						}
					}					
				}
			} catch (e) {
				log.error({
					title: 'INFO updateSOCost',
					details: e
				});
			}

		}

		function beforeSubmit(scriptContext) {
			var currentRecord = scriptContext.newRecord;
			
			var lineCount = currentRecord.getLineCount('item');
			var lineId = 0;
			
			for (var j = 0; j < lineCount; j++) {
				var soLineNum = currentRecord.getSublistValue('item', 'custcol_so_line_number', j);
				
				if (soLineNum) {		
					lineId = soLineNum;
				}
			}
			
			for (var j = 0; j < lineCount; j++) {
				var povendor = currentRecord.getSublistValue('item', 'povendor', j);
				var poid = currentRecord.getSublistValue('item', 'poid', j);
				var sync = currentRecord.getSublistValue('item', 'custcol_keep_po_so_synced', j);
				
				if (povendor && !poid && sync) {		
					currentRecord.setSublistValue('item', 'custcol_so_line_number', j, ++lineId);
				}
			}

			if (scriptContext.type !== 'create' && scriptContext.type !== 'edit' && scriptContext.type !== 'xedit')
				return;
			updateSOCost(currentRecord,scriptContext.oldRecord,scriptContext.type); //to replace workflow functionality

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
        function getDropShipPO(soID) {
			//return PO if the subcrew on the SO is blank or the subcrew on the PO does not match the subcrew on the SO
			//if matches, then it has already been set. The subcrew on the SO takes priority
			//if there is not subcrew on the SO, then pull the vendor ID from the drop shipped item, a separate query to the SO
			var sTime = new Date().getTime();
			var subcrewFormula = "Case When ({createdfrom.custbody_ic_sub_crew} is Null) or ({createdfrom.custbody_ic_sub_crew} != {entity}) then 1 else 0 end";
			var filters = [
				search.createFilter({ name: 'internalid', join: 'createdfrom', operator: 'anyof', values: [soID] }),
				search.createFilter({ name: 'mainline', operator: search.Operator.IS, values: 'T' }),
				search.createFilter({ name: 'formulanumeric', operator: search.Operator.EQUALTO, formula: subcrewFormula, values: [1] }),
			];

			var poSearch = search.create({
				type: search.Type.PURCHASE_ORDER,
				filters: filters,
				columns: ['internalid']
			});
          //issues in production with fields that do not exist, form type? custbody_ic_supervisor 
			//log.debug('PO Search Create Time', [soID, ((new Date().getTime()) - sTime) / 1000]);
			//sTime = new Date().getTime();
			var poid = 0;
			var poCount = 0;
			poSearch.run().each(function (result) {
				poCount = poCount + 1;
				if (poCount == 1) {
					poid = result.getValue({ name: 'internalid' });
					//var povendor = result.getValue({ name: 'entity' });
				} else {
					log.debug('ISSUE:Multiple POs returned', [soID, poid]);
				}

				return true;  //should never have more than one drop shipped PO linked to SO
			});

			//if joining to createdfrom then get all SO fields at the same time,createdfrom.custbody_ic_sub_crew etc.
			//will still have to get item vendor if not on SO
			log.debug('PO Search Run Time and Results', [soID, poid, ((new Date().getTime()) - sTime) / 1000]);
			return poid;
		}
      
		function afterSubmit(scriptContext) {
			if (scriptContext.type !== 'create' && scriptContext.type !== 'edit' && scriptContext.type !== 'xedit')
				return;
            var startTime = new Date().getTime();
            //getDropShipPO(scriptContext.newRecord.id);
			var currentRecord = record.load({
				type: record.Type.SALES_ORDER,
				id: scriptContext.newRecord.id
			});
            var customform = currentRecord.getValue('customform'); //debug
            var subsidiary = currentRecord.getValue('subsidiary'); //debug

			var vendorId = currentRecord.getValue('custbody_ic_sub_crew');
			var scheduleDate = currentRecord.getValue('custbody_ic_sched_date');
			var closeStatus = currentRecord.getValue('custbody_ic_close_status');
			//var projectAddress = currentRecord.getValue('job');
			var community = currentRecord.getValue('custbody_ic_community');
			var builder = currentRecord.getValue('entity');
			var branch = currentRecord.getValue('custbody_cseg_branch');
			var planName = currentRecord.getValue('custbody_plan_number');
			var sqFootage = currentRecord.getValue('custbody85');
			var supervisor = currentRecord.getValue('custbody_ic_supervisor');
			var woType = currentRecord.getValue('custbody_workorder_type');
	
			
			var salesOrderId = currentRecord.id;
			
			try {
				var purchaseOrders = [];
				var lineCount = currentRecord.getLineCount('item');
				
				for (var j = 0; j < lineCount; j++) {
					var purchaseOrderId = currentRecord.getSublistValue('item', 'poid', j);
		
					if (purchaseOrderId) {
						if (!vendorId) {
							var itemId = currentRecord.getSublistValue('item', 'item', j);
							
							var vendorLookup = search.lookupFields(
									{
										type : 'item',
										id : itemId,
										columns :
											[
													'vendor'
											]
									});
							
							var preferredVendor = vendorLookup.vendor;
							
							if (preferredVendor)
								purchaseOrders[purchaseOrderId] = preferredVendor[0].value;
						}
						else
							purchaseOrders[purchaseOrderId] = vendorId;
						
						log.debug('vendorId',[salesOrderId,purchaseOrderId,purchaseOrders[purchaseOrderId]]);
					}
				}
				
				var poFieldValues = {};
				poFieldValues['custbody_ic_sched_date'] = scheduleDate || '';
				poFieldValues['custbody_ic_close_status'] = closeStatus || '';
				//poFieldValues['custbody_project'] = projectAddress || '';
				poFieldValues['custbody_ic_community'] = community || '';
				poFieldValues['custbody_builder'] = builder || '';
				poFieldValues['custbody_cseg_branch'] = branch || '';
				poFieldValues['custbody_plan_number'] = planName || '';
				poFieldValues['custbody2'] = sqFootage || '';
				poFieldValues['custbody_ic_supervisor'] = supervisor || '';
				poFieldValues['custbody_workorder_type'] = woType || '';
				
				for (var purchaseOrderId in purchaseOrders) {
					poFieldValues['entity'] = purchaseOrders[purchaseOrderId];
					
					record.submitFields({
						type: record.Type.PURCHASE_ORDER,
						id: purchaseOrderId,
						values: poFieldValues
					});
				}
				log.debug('Time Elapsed SO Utils AfterSubmit', [salesOrderId, ((new Date().getTime()) - startTime) / 1000,customform,subsidiary,scriptContext.type]);
				/*var eventId = currentRecord.getValue('custbody_ic_so_event');
				var event = null;
				
				if (eventId) {
					event = record.load({
						type: record.Type.CALENDAR_EVENT, 
						id: contactId,
						isDynamic: true
					});
				}
				else {
					event = record.create({
						type: record.Type.CALENDAR_EVENT,
						isDynamic: true
					});
				}
				
				var company = currentRecord.getValue('entity');
				var title = currentRecord.getValue('custbody_ic_wo_title');
				var address = currentRecord.getText('job');
				var workOrderType = currentRecord.getValue('custbody_ic_so_event');
				var city = currentRecord.getValue('custbody_ic_city');
				var community = currentRecord.getText('custbody_ic_community');
				var supervisor = currentRecord.getValue('custbody_ic_supervisor');
				var technician = currentRecord.getValue('custbody_ic_technician');
				var scheduleDate = currentRecord.getValue('custbody_ic_sched_date');
				var startTime = currentRecord.getValue('custbody_ic_wo_start_time');
				var endTime = currentRecord.getValue('custbody_ic_wo_complete_time');
				
				event.setValue('customform', '12');
				event.setValue('company', parseInt(company));
				event.setValue('transaction', parseInt(salesOrderId));
				event.setValue('title', title);
				//event.setValue('transaction', workOrderType);
				//event.setValue('transaction', city);
				event.setValue('location', address);
				//event.setValue('contact', parseInt(supervisor));
				//event.setValue('transaction', technician);
				
				if (scheduleDate)
					event.setValue('startdate', scheduleDate);
				
				if (startTime)
					event.setValue('starttime', startTime);
				
				if (endTime)
					event.setValue('endtime', endTime);
				
				eventId = event.save();
				log.debug('Event Upserted, ID: ' + eventId);
				
				record.submitFields({
					type: record.Type.SALES_ORDER,
					id: salesOrderId,
					values: {
						custbody_ic_so_event: eventId
					}
				});*/
              
			}
			catch (e) {
				log.error('Error', JSON.stringify(e));
			}
		}
	
		return {
			beforeLoad: beforeLoad,
			beforeSubmit: beforeSubmit//,
			//afterSubmit: afterSubmit
		};
		
	});
	