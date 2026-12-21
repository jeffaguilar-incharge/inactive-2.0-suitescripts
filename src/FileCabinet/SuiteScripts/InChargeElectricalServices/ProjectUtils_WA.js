/**
 * @NApiVersion 2.x
 * @NScriptType workflowactionscript
 */
define(['N/record', 'N/search'],
/**
 * @param {record} record
 * @param {search} search
 */
function(record, search) {
   
    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2016.1
     */
    function onAction(scriptContext) {
		var startTime = new Date().getTime();
    	var currentRecord = scriptContext.newRecord;
    	var projectId = currentRecord.id;
    	var city = currentRecord.getValue('custentity_ci_prj_city');
    	//var branch = currentRecord.getValue('custentity_cseg_branch');
    	var community = currentRecord.getValue('custentity_ic_community'); //number
    	var planName = currentRecord.getValue('custentity_plan_name');
    	var sqFootage = currentRecord.getValue('custentity_ic_total_sqft');
    	//cseg_ic_division
		if (!projectId)
			return;
		var debugInfo = [projectId,city||'',community||'',planName||'',sqFootage||''];
		//log.debug('Project Update, IDs: ',[projectId,city||'',community||'',planName||'',sqFootage||'']);    	
		
		if (!city) {
			var city_filter = ['custbody_ic_city', 'isnotempty',''];
		} else {
			var city_filter = ['custbody_ic_city', 'isnot', city];
		}

		if (!planName) {
			var plan_filter = ['custbody_plan_number', 'isnotempty',''];
		} else {
			var plan_filter = ['custbody_plan_number', 'isnot', planName];
		}

		if (!sqFootage) {
			var sqf_filter = ['custbody85', 'isnotempty',''];
		} else {
			var sqf_filter = ['custbody85', 'isnot', sqFootage];
		}

		if (!community) {
			var com_filter = ['formulanumeric: Case When {custbody_ic_community} is Null then 1 else 0 end', 'equalto','0']; //is not none
		} else {
			var com_filter = ['custbody_ic_community', 'noneof', community];
		}

		var filters = [ 
			['jobMain.internalid', 'is', projectId], 'AND',
			['mainline', 'is', true], 'AND',
			[ 
			  city_filter, 'OR',
			  com_filter, 'OR',
			  plan_filter, 'OR',
			  sqf_filter  
			]
		  ];
		//log.debug('filters',filters); 
		var salesOrderSearch = search.create({
            type: 'salesorder',
            filters: filters
        });
		
		var salesOrderIds = [];
		
		salesOrderSearch.run().each(function(result) {
			salesOrderIds.push(result.id);			
			return true;
		});
		var endTime1 = new Date().getTime();
		//log.debug('after search',(endTime1 - startTime)/1000);
		debugInfo.push('after search='+ ((endTime1 - startTime)/1000));
		debugInfo.push(salesOrderIds.length);
		for (var j = 0; j < salesOrderIds.length; j++) {
			var salesOrderId = salesOrderIds[j];
			
			try {
				/** orig load and save code
				var salesOrder = record.load({
					type: record.Type.SALES_ORDER, 
		    	    id: salesOrderId,
		    	    isDynamic: true
		    	});
				
				salesOrder.setValue('custbody_ic_city',  city || '');
				//salesOrder.setValue('custbody_cseg_branch', branch || '');
				salesOrder.setValue('custbody_ic_community', community || '');
				salesOrder.setValue('custbody_plan_number', planName || '');
				salesOrder.setValue('custbody85', sqFootage || '');
				*/
				/**
				var sodiv = salesOrder.getValue({fieldId: 'cseg_ic_division'});
				//work around, need workflow to set default when blank
				if (!sodiv) {
					sodiv = 1; //Electrical Services
					salesOrder.setValue('cseg_ic_division', sodiv);
				}
				*/
				/** orig load and save code
				salesOrder.save({ignoreMandatoryFields: true}); //ignore division error
				*/
				//using submitFields appears to be faster than load and save
				var soFieldVals = {};
				soFieldVals['custbody_ic_city'] =  city || '';
				soFieldVals['custbody_ic_community'] =  community || '';
				soFieldVals['custbody_plan_number'] =  planName || '';
				soFieldVals['custbody85'] =  sqFootage || '';
				record.submitFields({
					type: record.Type.SALES_ORDER,
					id: salesOrderId,
					enableSourcing: false,
        			ignoreMandatoryFields : true,
					values: soFieldVals
				});

				//log.debug('Sales Order Updated, ID: ' + salesOrderId);
			}
			catch (e) {
				log.error(e.name, e.message);
			}
		}
		var endTime = new Date().getTime();
		debugInfo.push('exec time='+ ((endTime - startTime)/1000));
		log.debug('debug info',debugInfo);
    }

    return {
        onAction : onAction
    };
    
});
