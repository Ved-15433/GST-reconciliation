import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import joblib
import os
from typing import List, Dict

class MLService:
    def __init__(self, model_path: str = "backend/app/models/risk_model.joblib"):
        self.model_path = model_path
        self.model = self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            return joblib.load(self.model_path)
        else:
            # Initialize a new Isolation Forest for anomaly detection
            # Contamination is set to 0.1 (predicting roughly 10% anomalies)
            return IsolationForest(contamination=0.1, random_state=42)

    def extract_features(self, df: pd.DataFrame, recon_details: List[Dict]) -> pd.DataFrame:
        """
        Converts reconciliation results into a numerical feature matrix.
        """
        # Create a mapping for quick lookup
        recon_map = {item['invoice_no']: item for item in recon_details}
        
        features = []
        for idx, row in df.iterrows():
            inv_no = row['invoice_no']
            detail = recon_map.get(inv_no, {})
            
            # Numeric Features
            taxable_val = float(row.get('taxable_value', 0))
            total_tax = float(row.get('cgst', 0) + row.get('sgst', 0) + row.get('igst', 0))
            tax_ratio = total_tax / taxable_val if taxable_val > 0 else 0
            
            # Categorical Flags to Numeric
            is_mismatch = 1 if detail.get('status') == 'Mismatch' else 0
            missing_g1 = 1 if "MISSING_IN_GSTR1" in detail.get('flags', []) else 0
            val_disc = 1 if "VALUE_DISCREPANCY_G1" in detail.get('flags', []) else 0
            
            features.append([
                taxable_val,
                total_tax,
                tax_ratio,
                is_mismatch,
                missing_g1,
                val_disc
            ])
            
        return pd.DataFrame(features, columns=[
            'taxable_val', 'total_tax', 'tax_ratio', 
            'is_mismatch', 'missing_g1', 'val_disc'
        ])

    def predict_risk_scores(self, df: pd.DataFrame, recon_details: List[Dict]) -> List[float]:
        """
        Predicts anomaly scores (0 to 1 scale, where 1 is highest risk).
        """
        if df.empty:
            return []
            
        X = self.extract_features(df, recon_details)
        
        # Fit model on current batch if not enough history (cold start)
        if hasattr(self.model, "fit"):
            self.model.fit(X)
            
        # Decision function returns raw scores (lower = more anomalous)
        raw_scores = self.model.decision_function(X)
        
        # Normalize to 0-1 range for risk (Higher mean = lower risk, so we invert)
        # Note: IsolationForest scores: higher is normal, lower is anomalous.
        # We want: 0 is clean, 1 is high risk.
        min_score = np.min(raw_scores)
        max_score = np.max(raw_scores)
        
        if max_score == min_score:
            normalized = np.zeros_like(raw_scores)
        else:
            normalized = (max_score - raw_scores) / (max_score - min_score)
            
        return [round(float(s) * 100, 2) for s in normalized]

    def get_global_risk_score(self, individual_scores: List[float]) -> int:
        if not individual_scores:
            return 0
        # Weighted mean favoring high risk outliers
        sorted_scores = sorted(individual_scores, reverse=True)
        top_k = sorted_scores[:max(1, len(sorted_scores)//5)] # Top 20%
        return int(np.mean(top_k))
