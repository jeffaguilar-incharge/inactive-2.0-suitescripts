/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/runtime', 'N/ui/serverWidget'],
/**
 * @param {record} record
 * @param {runtime} runtime
 * @param {serverWidget} serverWidget
 */
function(record, runtime, serverWidget) {
   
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
        log.debug('beforeLoad',runtime.executionContext);
    	if (runtime.executionContext !== runtime.ContextType.USER_INTERFACE || scriptContext.type === scriptContext.UserEventType.VIEW || scriptContext.type === scriptContext.UserEventType.DELETE)
    		return;
    	
    	var form = scriptContext.form;
    	
    	var streetNumberField = form.addField({
    	    id : 'custpage_street_number',
    	    type : serverWidget.FieldType.INTEGER,
    	    label : 'Street #'
    	});
    	
    	var prefixField = form.addField({
    	    id : 'custpage_prefix',
    	    type : serverWidget.FieldType.SELECT,
    	    label : 'Prefix',
    	    source : 'customrecord_address_prefix'
    	});
    	
    	streetNumberField.updateLayoutType({
    	    layoutType : serverWidget.FieldLayoutType.STARTROW
    	});
    	
    	prefixField.updateLayoutType({
    	    layoutType : serverWidget.FieldLayoutType.ENDROW
    	});
    	
    	var streetField = form.addField({
    	    id : 'custpage_street',
    	    type : serverWidget.FieldType.TEXT,
    	    label : 'Street'
    	});
    	
    	var suffixField = form.addField({
    	    id : 'custpage_suffix',
    	    type : serverWidget.FieldType.SELECT,
    	    label : 'Suffix',
    	    source : 'customrecord_address_suffix'
    	});
    	
    	streetField.updateLayoutType({
    	    layoutType : serverWidget.FieldLayoutType.STARTROW
    	});
    	
    	suffixField.updateLayoutType({
    	    layoutType : serverWidget.FieldLayoutType.ENDROW
    	});
    	
    	var unitField = form.addField({
    	    id : 'custpage_unit',
    	    type : serverWidget.FieldType.TEXT,
    	    label : 'Unit'
    	});
    	
    	form.insertField({
    	    field : streetNumberField,
    	    nextfield : 'custentity_ci_prj_street_address'
    	});
    	
    	form.insertField({
    	    field : prefixField,
    	    nextfield : 'custentity_ci_prj_street_address'
    	});
    	
    	form.insertField({
    	    field : streetField,
    	    nextfield : 'custentity_ci_prj_street_address'
    	});
    	
    	form.insertField({
    	    field : suffixField,
    	    nextfield : 'custentity_ci_prj_street_address'
    	});
    	
    	form.insertField({
    	    field : unitField,
    	    nextfield : 'custentity_ci_prj_street_address'
    	});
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

    }

    return {
        beforeLoad: beforeLoad,
        beforeSubmit: beforeSubmit,
        afterSubmit: afterSubmit
    };
    
});
