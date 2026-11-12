import type { KnowledgeGraphData } from "../types/NodeGraph.types";

// basic service -> need to update
export async function fetchKnowledgeGraph(): Promise<KnowledgeGraphData> {
  const response = await fetch(`${import.meta.env.VITE_API_LOCAL_ENV}/graph`);
  if (!response.ok) {
    throw new Error(`Failed to fetch graph data: ${response.status}`);
  }
  return response.json();
}

// Mock service for testing
/* export async function fetchKnowledgeGraph(): Promise<KnowledgeGraphData> {
  return {
    nodes: [
      {
        id: "43987-1442-36349-1-10-20260812.pdf",
        name: "43987-1442-36349-1-10-20260812.pdf",
        group: "paper",
      },
      {
        id: "dataset_raw_1d_ecg_signals",
        name: "Raw 1D ECG signals",
        group: "dataset",
      },
      {
        id: "method_differentially_private_ecg_hea...",
        name: "Differentially Private ECG Hea...",
        group: "methodology",
      },
      {
        id: "ref_privecg_[nolin-lapalme_et_al._2023]",
        name: "PrivECG [Nolin-Lapalme et al. 2023]",
        group: "reference",
      },
      {
        id: "ref_rdp-gan_[ma_et_al._2023]",
        name: "RDP-GAN [Ma et al. 2023]",
        group: "reference",
      },
      {
        id: "ref_differential_privacy_for_arrhythmia_classification_[ghazarian_et_al._2024]",
        name: "Differential Privacy for Arrhythmia Classification [Ghazarian et al. 2024]",
        group: "reference",
      },
      {
        id: "ref_dp-sgd_for_heartbeat_anomaly_detection_[elkomy_et_al._2025]",
        name: "DP-SGD for Heartbeat Anomaly Detection [ElKomy et al. 2025]",
        group: "reference",
      },
      {
        id: "ref_federated_learning_with_dp-sgd_[agrawal_et_al._2024]",
        name: "Federated Learning with DP-SGD [Agrawal et al. 2024]",
        group: "reference",
      },
      {
        id: "ref_ecg_classification_in_the_encrypted_domain_[barni_et_al._2011]",
        name: "ECG Classification in the Encrypted Domain [Barni et al. 2011]",
        group: "reference",
      },
    ],
    links: [
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "dataset_raw_1d_ecg_signals",
        relation: "uses_dataset",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "method_differentially_private_ecg_hea...",
        relation: "employs_method",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_privecg_[nolin-lapalme_et_al._2023]",
        relation: "builds_upon",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_rdp-gan_[ma_et_al._2023]",
        relation: "builds_upon",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_differential_privacy_for_arrhythmia_classification_[ghazarian_et_al._2024]",
        relation: "builds_upon",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_dp-sgd_for_heartbeat_anomaly_detection_[elkomy_et_al._2025]",
        relation: "builds_upon",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_federated_learning_with_dp-sgd_[agrawal_et_al._2024]",
        relation: "builds_upon",
      },
      {
        source: "43987-1442-36349-1-10-20260812.pdf",
        target: "ref_ecg_classification_in_the_encrypted_domain_[barni_et_al._2011]",
        relation: "builds_upon",
      },
    ],
  };
} */