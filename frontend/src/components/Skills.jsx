// Skills grouped by category, each as a tag cloud.
import { skillGroups } from "../data/skills";
import Section from "./common/Section";
import "./Skills.css";

export default function Skills() {
  return (
    <Section id="skills" index="04" title="Skills & Tools" altBg>
      <div className="skills">
        {skillGroups.map((group) => (
          <div key={group.category} className="skills__group">
            <h3 className="skills__category">{group.category}</h3>
            <ul className="skills__list">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
