import pandas as pd
from rapidfuzz import process, fuzz
from typing import Dict, List, Optional, Tuple
import logging

logger = logging.getLogger("DataService")

class DataService:
    REQUIRED_FIELDS = {
        "invoice_no": ["invoice_no", "invoice_number", "inv_no", "bill_no", "doc_no"],
        "supplier_gstin": ["supplier_gstin", "vendor_gstin", "seller_gstin", "supplier", "vendor"],
        "purchaser_gstin": ["purchaser_gstin", "buyer_gstin", "customer_gstin", "client_gstin", "purchaser", "buyer"],
        "taxable_value": ["taxable_value", "taxable_val", "value", "assessable_value", "amount", "total_taxable"]
    }
    
    OPTIONAL_FIELDS = {
        "cgst": ["cgst", "central_tax"],
        "sgst": ["sgst", "state_tax"],
        "igst": ["igst", "integrated_tax"],
        "date": ["date", "invoice_date", "inv_date", "dated"],
        "tax_rate": ["tax_rate", "rate", "gst_rate"],
        "company_name": ["supplier_name", "vendor_name", "name", "company", "party_name"],
        "purchaser_name": ["recipient_name", "buyer_name", "customer_name", "client_name"]
    }

    def auto_map_columns(self, df_columns: List[str]) -> Dict[str, str]:
        """
        Attempts to map CSV columns to internal schema using fuzzy matching and synonyms.
        Returns a mapping of {internal_name: csv_column_name}.
        """
        mapping = {}
        normalized_cols = [c.lower().strip().replace(" ", "_").replace(".", "_") for c in df_columns]
        normalized_to_original = dict(zip(normalized_cols, df_columns))
        
        # Combine all targets
        all_targets = {**self.REQUIRED_FIELDS, **self.OPTIONAL_FIELDS}
        
        for internal_name, synonyms in all_targets.items():
            # 1. Check direct synonyms/exact matches
            match = None
            for syn in synonyms:
                if syn in normalized_cols:
                    match = normalized_to_original[syn]
                    break
            
            # 2. If no direct match, use fuzzy similarity on the internal_name itself
            if not match:
                best_match = process.extractOne(internal_name, df_columns, scorer=fuzz.WRatio)
                if best_match and best_match[1] > 85:
                    match = best_match[0]
            
            # 3. Try fuzzy on synonyms
            if not match:
                for syn in synonyms:
                    best_syn_match = process.extractOne(syn, df_columns, scorer=fuzz.WRatio)
                    if best_syn_match and best_syn_match[1] > 90:
                        match = best_syn_match[0]
                        break
                        
            if match:
                mapping[internal_name] = match
                
        return mapping

    def prepare_dataframe(self, df: pd.DataFrame, mapping: Dict[str, str]) -> pd.DataFrame:
        """
        Renames columns based on mapping and applies defaults for missing fields.
        """
        # Inverse mapping: {csv_col: internal_name}
        rename_map = {v: k for k, v in mapping.items()}
        df = df.rename(columns=rename_map)
        
        # Ensure only internal names exist for mapped columns
        # Fill defaults for missing required or optional fields
        if "invoice_no" not in df.columns:
            df["invoice_no"] = [f"UNKNOWN-{i}" for i in range(len(df))]
        
        # Defaults for tax columns
        for col in ["cgst", "sgst", "igst", "taxable_value"]:
            if col not in df.columns:
                df[col] = 0.0
            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0.0)
            
        if "date" not in df.columns:
            df["date"] = "2024-03-01"
            
        if "supplier_gstin" not in df.columns:
            df["supplier_gstin"] = "UNKNOWN_SUPPLIER"
            
        if "purchaser_gstin" not in df.columns:
            df["purchaser_gstin"] = "GST_YOUR_COMPANY"

        return df
