/**
 * @NApiVersion 2.x
 * @NScriptType workflowactionscript
 */
 /**
 * Description
 *   
 * Change history
 *  8/31/2024: Created
 **/
 
 define(['N/record', 'N/search', 'N/format'],
    /**
     * @param {record} record
     * @param {search} search
     */
    function(record, search, format) {
       
        /**
         * Definition of the Suitelet script trigger point.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @Since 2016.1
         */
        function onAction(scriptContext) {
            function isNullOrEmpty(str) {
                return (str == undefined || str == null || str == '') ? true : false;
            }
               var currentRecord = scriptContext.newRecord;
            var bidID = currentRecord.id;
    
            if (!bidID)
                return;
    
            var bidType = currentRecord.getValue('custbody_ic_bid_type');
            var currentcount = currentRecord.getValue('custbody_ic_bid_total_item_count');
            currentcount = isNullOrEmpty(currentcount) ? 0 : currentcount;
            var currenttrans = currentRecord.getValue('custbody_ic_bid_item_page_transition');
            currenttrans = isNullOrEmpty(currenttrans) ? "" : currenttrans;            
    
            if (bidType == 3) {
                var bidsearch = "customsearch_projectbid";
            } else 
            {    
                var bidsearch = "customsearch_masterbid";
            }
            var bidSrc = search.load({
                id: bidsearch 
            });
    
            bidSrc.filters.push(search.createFilter({
                name: "custrecord_bid_ig_bidestimate",
                operator: search.Operator.IS,
                values: bidID
            }));
            const maxPageSize = 1000; //1000 for actual
            var myPagedData = bidSrc.runPaged({ pageSize: maxPageSize });
            var paged_count = myPagedData.count; // This is the total result count of all pages
            var pages_total = myPagedData.pageRanges.length; // Returns array of PageRange objects
            var lastCatSource = "NA";
            
            if (paged_count>maxPageSize) {
                var myPage = myPagedData.fetch({index: 0}); //get page 1
                var result = myPage.data[maxPageSize-1]; //get last result on page 1, should always be index 999
                var cc = result.getText({
                        name: "custitemic_cost_category",
                        join: "CUSTRECORD_BIDESTIMATE_ITEMGROUP_ITEM",
                        summary: "GROUP"
                    });
                cc = isNullOrEmpty(cc) ? "None" : cc;
                
                var source = result.getValue({
                    name: "formulatext",
                    summary: "GROUP"
                });
                source = isNullOrEmpty(source) ? "- None -" : source;
                lastCatSource = cc + ":" + source; //save this to a field
            }
    
            log.debug('Bid Info',bidID + ','+ bidType + ','+ pages_total + ','+ paged_count + ','+ currentcount + ','+ lastCatSource);
    
            if (currentcount != paged_count) {    
               record.submitFields({
                type: "customsale106", 
                id: bidID,
                values: {'custbody_ic_bid_total_item_count': paged_count}
                });
            }    
            if (currenttrans != lastCatSource) {    
                record.submitFields({
                 type: "customsale106", 
                 id: bidID,
                 values: {'custbody_ic_bid_item_page_transition': lastCatSource}
                });
            }
                 
        }
    
        return {
            onAction : onAction
        };
        
    });