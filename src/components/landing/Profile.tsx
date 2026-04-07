import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import draMayra from "@/assets/dra-mayra-2.jpeg";

const timeline = [
  { year: "2010", text: "Graduação em Medicina - Universidade do Vale do Sapucaí" },
  { year: "2011", text: "Pós-graduação em Dermatologia - \nCentro de Ensino Superior de Valença\n" },
...
                  <span className="text-sm text-foreground whitespace-pre-line">{t.text}</span>
                </div>
              ))}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full bg-accent text-accent-foreground font-normal">
                  {tag}
                </Badge>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
