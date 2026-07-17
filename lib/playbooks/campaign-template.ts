export interface CampaignTemplateInput {
  country?: string;
  marketEventType: string;
  customerType?: string;
  product?: string;
  shippingLeadTime?: number;
  certificationLeadTime?: number;
  materialLeadTime?: number;
}

export interface CampaignMilestone {
  offsetDays: number;
  title: string;
  requiredPlan: string;
  recommendationType: string;
}

export function getCampaignPreparationTemplate(input: CampaignTemplateInput): CampaignMilestone[] {
  const shippingLeadTime = input.shippingLeadTime ?? 50;
  const certificationLeadTime = input.certificationLeadTime ?? 60;
  const materialLeadTime = input.materialLeadTime ?? 45;

  return [
    { offsetDays: -90, title: "确认客户活动意愿", requiredPlan: "客户是否参加该营销节点", recommendationType: "campaign_intent" },
    { offsetDays: -75, title: "确认销量目标和采购需求", requiredPlan: "目标销量、预计采购量、主推 SKU", recommendationType: "campaign_demand" },
    { offsetDays: -certificationLeadTime, title: "确认认证和准入需求", requiredPlan: "认证、页面资质、平台准入", recommendationType: "campaign_certification" },
    { offsetDays: -60, title: "确认价格、折扣和补贴", requiredPlan: "活动价格、渠道补贴、组合政策", recommendationType: "campaign_price" },
    { offsetDays: -shippingLeadTime, title: "确认备货和物流", requiredPlan: "备货数量、物流方式、到仓时间", recommendationType: "campaign_stock" },
    { offsetDays: -materialLeadTime, title: "准备视觉和内容素材", requiredPlan: "KV、产品图、短视频、页面素材", recommendationType: "campaign_material" },
    { offsetDays: -30, title: "确认广告、KOL 和页面", requiredPlan: "广告预算、KOL、页面排期", recommendationType: "campaign_ads" },
    { offsetDays: -14, title: "活动前库存和执行检查", requiredPlan: "库存、价格、页面、人员", recommendationType: "campaign_final_check" },
    { offsetDays: -3, title: "最终确认", requiredPlan: "最终活动表和联系人", recommendationType: "campaign_go_live" },
    { offsetDays: 7, title: "收集活动结果", requiredPlan: "销量、流量、转化、库存", recommendationType: "campaign_result" },
    { offsetDays: 14, title: "完成活动复盘", requiredPlan: "复盘结论、补货、下次动作", recommendationType: "campaign_review" }
  ];
}

export function campaignActionScore(relevance: number, actionability: number, timeliness: number, commercialValue: number) {
  return relevance * actionability * timeliness * commercialValue;
}
