import pandas as pd
import numpy as np
from typing import List, Dict, Tuple
import io

class ReconService:
    def __init__(self, graph_service=None):
        self.graph_service = graph_service

    def generate_mock_datasets(self, input_df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Programmatically generates mock GSTR-1 and GSTR-2B based on input.
        Introduces intentional noise for demonstration.
        """
        # GSTR-1 (Supplier Side) - 95% match, with some amount changes
        gstr1_df = input_df.copy()
        
        # Introduce a 10% value mismatch in 2 random rows
        if len(gstr1_df) > 2:
            indices = gstr1_df.sample(n=2).index
            gstr1_df.loc[indices, 'taxable_value'] *= 1.05 
            
        # Drop 1 row to simulate "Missing in GSTR-1"
        if len(gstr1_df) > 5:
            gstr1_df = gstr1_df.drop(gstr1_df.index[0])

        # GSTR-2B (Recipient Side) - Should match input PR mostly
        gstr2b_df = input_df.copy()
        
        # Change tax amount on one row
        if len(gstr2b_df) > 3:
            idx = gstr2b_df.index[2]
            gstr2b_df.loc[idx, 'cgst'] += 100

        return gstr1_df, gstr2b_df

    async def perform_3way_reconciliation(self, input_df: pd.DataFrame) -> Dict:
        """
        Main logic to match Invoices by No, GSTIN, and Tax Values.
        Identifies missing links and value discrepancies.
        """
        # 1. Clean input columns
        tax_cols = ['taxable_value', 'cgst', 'sgst', 'igst']
        for col in tax_cols:
            if col not in input_df.columns:
                input_df[col] = 0
            input_df[col] = pd.to_numeric(input_df[col], errors='coerce').fillna(0)

        # 2. Generate Government Side Mocks
        gstr1, gstr2b = self.generate_mock_datasets(input_df)

        # 3. Structured Comparison (Outer Join)
        # We merge Purchase Register (Input) vs GSTR-1 vs GSTR-2B
        merged = pd.merge(
            input_df, gstr1, 
            on=['invoice_no', 'supplier_gstin'], 
            how='outer', suffixes=('_pr', '_g1')
        )
        
        merged = pd.merge(
            merged, gstr2b,
            on=['invoice_no', 'supplier_gstin'],
            how='outer', suffixes=('', '_g2b')
        )

        results = []
        summary = {
            "total_count": len(merged),
            "fully_matched": 0,
            "mismatches": 0,
            "itc_at_risk": 0
        }

        # 4. Comparison Logic Loop
        for _, row in merged.iterrows():
            mismatch_flags = []
            status = "Clean"

            # Check for missing filings
            if pd.isna(row.get('invoice_no')): continue # Safety
            
            is_in_pr = not pd.isna(row.get('taxable_value_pr'))
            is_in_g1 = not pd.isna(row.get('taxable_value_g1'))
            is_in_g2b = not pd.isna(row.get('taxable_value')) # g2b columns have no suffix in second merge

            if is_in_pr and not is_in_g1:
                mismatch_flags.append("MISSING_IN_GSTR1")
            if is_in_pr and not is_in_g2b:
                mismatch_flags.append("MISSING_IN_GSTR2B")

            # Check for Value Discrepancies (using 1.0 threshold for rounding)
            if is_in_pr and is_in_g1:
                if abs(row['taxable_value_pr'] - row['taxable_value_g1']) > 1:
                    mismatch_flags.append("VALUE_DISCREPANCY_G1")
            
            if is_in_pr and is_in_g2b:
                pr_tax = row['cgst_pr'] + row['sgst_pr'] + row['igst_pr']
                g2b_tax = row['cgst'] + row['sgst'] + row['igst']
                if abs(pr_tax - g2b_tax) > 1:
                    mismatch_flags.append("TAX_AMOUNT_MISMATCH")

            if mismatch_flags:
                status = "Mismatch"
                summary["mismatches"] += 1
                summary["itc_at_risk"] += (row.get('cgst_pr', 0) + row.get('sgst_pr', 0) + row.get('igst_pr', 0))
            else:
                summary["fully_matched"] += 1

            results.append({
                "invoice_no": row['invoice_no'],
                "supplier": row['supplier_gstin'],
                "purchaser": row.get('purchaser_gstin_pr', row.get('purchaser_gstin', 'N/A')),
                "status": status,
                "flags": mismatch_flags,
                "amount": row.get('taxable_value_pr', row.get('taxable_value_g1', 0)),
                "tax_pr": row.get('cgst_pr', 0) + row.get('sgst_pr', 0) + row.get('igst_pr', 0)
            })

        # Generate CSV string for export
        output_df = pd.DataFrame(results)
        csv_buffer = io.StringIO()
        output_df.to_csv(csv_buffer, index=False)

        return {
            "summary": summary,
            "mismatch_details": results,
            "export_csv": csv_buffer.getvalue()
        }
