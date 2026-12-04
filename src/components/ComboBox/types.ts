export interface ComboBoxOption {
  /**
   * The label or display text
   */
  label?: string;
  /**
   * The option value (used for selection)
   */
  value: string;
  /**
   * Display value shown in input when selected (defaults to label)
   */
  displayValue?: string;
  /**
   * Additional terms for filtering
   */
  filterTerms?: string[];
  /**
   * Optional group name. A divider is drawn between neighbouring options whose groups differ.
   * Options without a group count as one group of their own, so a list that mixes grouped and ungrouped
   * options gets a divider wherever the two meet. Give every option a group, or none.
   */
  group?: string;
}
